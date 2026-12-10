import React from 'react';
import { aiInfoBodyHtml } from '../lib/aiInfo';

// /ai-info: plain facts for AI assistants. The HTML comes from src/lib/aiInfo.ts, the same
// source the server uses for crawlers and for /llms.txt, so all of them say the same thing.
// It is our own fixed content (escaped there), never user input.
const html = aiInfoBodyHtml();

export const AiInfoPage: React.FC = () => <div dangerouslySetInnerHTML={{ __html: html }} />;
