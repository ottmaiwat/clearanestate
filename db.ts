import mysql from 'mysql2/promise';

let pool: mysql.Pool | null = null;
let schemaReady: Promise<void> | null = null;

export function isDbConfigured(): boolean {
  return !!(process.env.DB_HOST && process.env.DB_USER && process.env.DB_NAME);
}

export function getPool(): mysql.Pool | null {
  if (!isDbConfigured()) return null;
  if (!pool) {
    // Support both TCP (host:port) and Unix socket connections
    // If DB_HOST starts with "/" it's treated as a socket path, or use DB_SOCKET if provided
    const socketPath = process.env.DB_SOCKET || (process.env.DB_HOST?.startsWith('/') ? process.env.DB_HOST : null);

    const config: any = {
      user: process.env.DB_USER,
      password: process.env.DB_PASSWORD,
      database: process.env.DB_NAME,
      waitForConnections: true,
      connectionLimit: 5,
    };

    if (socketPath) {
      config.socketPath = socketPath;
    } else {
      config.host = process.env.DB_HOST;
      config.port = process.env.DB_PORT ? Number(process.env.DB_PORT) : 3306;
    }

    pool = mysql.createPool(config);
  }
  return pool;
}

// Creates the tables on first use if they don't already exist. Safe to call repeatedly.
export function ensureSchema(): Promise<void> {
  if (schemaReady) return schemaReady;

  schemaReady = (async () => {
    const db = getPool();
    if (!db) return;

    await db.query(`
      CREATE TABLE IF NOT EXISTS pending_submissions (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        category VARCHAR(100) NOT NULL,
        city VARCHAR(100) NOT NULL,
        state VARCHAR(10) NOT NULL,
        phone VARCHAR(50),
        website VARCHAR(255),
        email VARCHAR(255) NOT NULL,
        contact_name VARCHAR(255),
        description TEXT,
        services JSON,
        submitted_at DATE NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS listings (
        id VARCHAR(64) PRIMARY KEY,
        name VARCHAR(255) NOT NULL,
        tagline VARCHAR(500),
        category VARCHAR(100) NOT NULL,
        city VARCHAR(100) NOT NULL,
        state VARCHAR(10) NOT NULL,
        phone VARCHAR(50),
        website VARCHAR(255),
        email VARCHAR(255),
        description TEXT,
        services JSON,
        featured BOOLEAN DEFAULT FALSE,
        rating DECIMAL(2,1) DEFAULT 5.0,
        review_count INT DEFAULT 0,
        years_in_business INT,
        insured BOOLEAN DEFAULT TRUE,
        bonded BOOLEAN DEFAULT TRUE,
        hours VARCHAR(255),
        claimed BOOLEAN DEFAULT FALSE,
        address VARCHAR(255),
        created_at DATE NOT NULL,
        stripe_subscription_id VARCHAR(255)
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS quote_requests (
        id VARCHAR(64) PRIMARY KEY,
        listing_id VARCHAR(64) NOT NULL,
        listing_name VARCHAR(255) NOT NULL,
        requester_name VARCHAR(255) NOT NULL,
        requester_email VARCHAR(255) NOT NULL,
        requester_phone VARCHAR(50),
        property_type VARCHAR(100),
        project_scope VARCHAR(100),
        timeline VARCHAR(100),
        notes TEXT,
        emailed_to_business BOOLEAN DEFAULT FALSE,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    await db.query(`
      CREATE TABLE IF NOT EXISTS claim_requests (
        id VARCHAR(64) PRIMARY KEY,
        listing_id VARCHAR(64) NOT NULL,
        listing_name VARCHAR(255) NOT NULL,
        claimant_name VARCHAR(255) NOT NULL,
        claimant_email VARCHAR(255) NOT NULL,
        claimant_phone VARCHAR(50),
        proof_details TEXT,
        status VARCHAR(20) NOT NULL DEFAULT 'pending',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // First-party traffic counter: page views, listing views, and contact clicks (call /
    // website). visitor_hash is a daily-rotating hash of IP + user agent, never the raw
    // values, so we can count unique visitors without cookies or storing personal data.
    await db.query(`
      CREATE TABLE IF NOT EXISTS listing_events (
        id BIGINT AUTO_INCREMENT PRIMARY KEY,
        event_type VARCHAR(20) NOT NULL,
        listing_id VARCHAR(64),
        page_path VARCHAR(255),
        visitor_hash CHAR(16) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_events_created (created_at),
        INDEX idx_events_listing (listing_id, created_at)
      )
    `);

    // Logos and photos uploaded by listing owners. Files live on disk (see photos.ts);
    // nothing shows publicly until the admin approves it.
    await db.query(`
      CREATE TABLE IF NOT EXISTS listing_photos (
        id VARCHAR(40) PRIMARY KEY,
        listing_id VARCHAR(64) NOT NULL,
        kind VARCHAR(10) NOT NULL,
        filename VARCHAR(100) NOT NULL,
        status VARCHAR(20) NOT NULL DEFAULT 'pending',
        uploaded_by VARCHAR(255),
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_photos_listing (listing_id, status)
      )
    `);

    // One row per monthly results email sent, so a month is never sent twice to a listing.
    // period is 'YYYY-MM'.
    await db.query(`
      CREATE TABLE IF NOT EXISTS monthly_reports (
        listing_id VARCHAR(64) NOT NULL,
        period CHAR(7) NOT NULL,
        sent_to VARCHAR(255) NOT NULL,
        sent_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (listing_id, period)
      )
    `);

    // Columns added after the listings table first shipped. CREATE TABLE IF NOT EXISTS
    // won't add them to an existing table, so add any that are missing.
    // featured_at: when the listing became featured - featured listings are shown in
    //   sign-up order, so the first business to feature in a city stays on top.
    // featured_price_cents: the yearly price that business locked in at checkout.
    // featured_email: the address the business paid with; monthly results go there.
    const [cols] = await db.query(
      `SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'listings'`
    );
    const existing = new Set((cols as any[]).map((c) => c.COLUMN_NAME));
    if (!existing.has('featured_at')) {
      await db.query('ALTER TABLE listings ADD COLUMN featured_at TIMESTAMP NULL DEFAULT NULL');
    }
    if (!existing.has('featured_price_cents')) {
      await db.query('ALTER TABLE listings ADD COLUMN featured_price_cents INT NULL DEFAULT NULL');
    }
    if (!existing.has('featured_email')) {
      await db.query('ALTER TABLE listings ADD COLUMN featured_email VARCHAR(255) NULL DEFAULT NULL');
    }

    // "How did you find us?" answers on the three public forms (new columns only, so
    // existing rows keep their data). found_us_detail is only filled for the AI option.
    for (const table of ['quote_requests', 'pending_submissions', 'claim_requests']) {
      const [tableCols] = await db.query(
        'SELECT COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = ?',
        [table]
      );
      const have = new Set((tableCols as any[]).map((c) => c.COLUMN_NAME));
      if (!have.has('found_us')) {
        await db.query(`ALTER TABLE ${table} ADD COLUMN found_us VARCHAR(100) NULL DEFAULT NULL`);
      }
      if (!have.has('found_us_detail')) {
        await db.query(`ALTER TABLE ${table} ADD COLUMN found_us_detail VARCHAR(500) NULL DEFAULT NULL`);
      }
      // Why the automatic checks held a free listing for review (JSON list of sentences).
      if (table === 'pending_submissions' && !have.has('auto_check_problems')) {
        await db.query('ALTER TABLE pending_submissions ADD COLUMN auto_check_problems TEXT NULL DEFAULT NULL');
      }
    }

    // One row per form sent, kept for the monthly "How did you find us?" count. The form
    // rows themselves don't last (approved and rejected submissions are deleted).
    // form: 'quote' | 'claim' | 'listing'. found_us is NULL when the person skipped it.
    const [logTables] = await db.query(
      `SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'found_us_answers'`
    );
    const logIsNew = (logTables as any[]).length === 0;
    await db.query(`
      CREATE TABLE IF NOT EXISTS found_us_answers (
        id INT AUTO_INCREMENT PRIMARY KEY,
        form VARCHAR(20) NOT NULL,
        found_us VARCHAR(100) NULL DEFAULT NULL,
        found_us_detail VARCHAR(500) NULL DEFAULT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_found_us_created (created_at)
      )
    `);
    if (logIsNew) {
      // First run only: copy the answers already sitting in the form tables. The question
      // went live on 2026-12-10, so earlier rows are left out rather than counted as skipped.
      for (const [table, form] of [['quote_requests', 'quote'], ['claim_requests', 'claim'], ['pending_submissions', 'listing']]) {
        await db.query(
          `INSERT INTO found_us_answers (form, found_us, found_us_detail, created_at)
           SELECT ?, found_us, found_us_detail, created_at FROM ${table}
           WHERE found_us IS NOT NULL OR created_at >= '2026-12-10'`,
          [form]
        );
      }
    }
  })();

  return schemaReady;
}
