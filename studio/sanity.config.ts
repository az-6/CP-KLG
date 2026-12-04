import { visionTool } from '@sanity/vision';
import { defineConfig } from 'sanity';
import { structureTool } from 'sanity/structure';
import { schemaTypes } from './schemaTypes';
import { structure } from './structure';

const projectId = process.env.SANITY_STUDIO_PROJECT_ID;
if (!projectId) throw new Error('SANITY_STUDIO_PROJECT_ID is required');

export default defineConfig({
  name: 'default',
  title: 'PT Katalis Lintas Global',
  projectId,
  dataset: process.env.SANITY_STUDIO_DATASET || 'production',
  plugins: [structureTool({ structure }), visionTool()],
  schema: {
    types: schemaTypes,
    // Hero Beranda hanya satu dokumen; jangan tawarkan "buat baru".
    templates: (templates) => templates.filter((template) => template.schemaType !== 'homeHero'),
  },
});
