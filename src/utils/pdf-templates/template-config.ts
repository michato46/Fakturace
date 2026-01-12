export type TemplateType = 'classic' | 'professional' | 'modern' | 'minimal' |
                         'elegant' | 'corporate' | 'creative' | 'bold' | 'simple';

export interface TemplateColors {
  primary: string;
  secondary: string;
  accent: string;
  background: string;
  text: string;
}

export interface TemplateFonts {
  heading: string;
  body: string;
}

export interface TemplateConfig {
  id: TemplateType;
  name: string;
  description: string;
  colors: TemplateColors;
  fonts: TemplateFonts;
}

export const templates: TemplateConfig[] = [
  {
    id: 'classic',
    name: 'Klasická',
    description: 'Tradiční černobílý design',
    colors: {
      primary: '#000000',
      secondary: '#666666',
      accent: '#000000',
      background: '#ffffff',
      text: '#000000'
    },
    fonts: { heading: 'times', body: 'times' }
  },
  {
    id: 'professional',
    name: 'Profesionální',
    description: 'Formální business design',
    colors: {
      primary: '#1e3a5f',
      secondary: '#f5f5f5',
      accent: '#1e3a5f',
      background: '#ffffff',
      text: '#333333'
    },
    fonts: { heading: 'helvetica', body: 'helvetica' }
  },
  {
    id: 'modern',
    name: 'Moderní',
    description: 'Čistý minimalistický styl',
    colors: {
      primary: '#3b82f6',
      secondary: '#f8fafc',
      accent: '#3b82f6',
      background: '#ffffff',
      text: '#1e293b'
    },
    fonts: { heading: 'helvetica', body: 'helvetica' }
  },
  {
    id: 'minimal',
    name: 'Minimální',
    description: 'Ultra čistý, hodně prostoru',
    colors: {
      primary: '#333333',
      secondary: '#fafafa',
      accent: '#333333',
      background: '#ffffff',
      text: '#333333'
    },
    fonts: { heading: 'helvetica', body: 'helvetica' }
  },
  {
    id: 'elegant',
    name: 'Elegantní',
    description: 'Sofistikovaný se zlatými akcenty',
    colors: {
      primary: '#b8860b',
      secondary: '#faf8f5',
      accent: '#b8860b',
      background: '#ffffff',
      text: '#333333'
    },
    fonts: { heading: 'times', body: 'times' }
  },
  {
    id: 'corporate',
    name: 'Korporátní',
    description: 'Striktní tabulkový layout',
    colors: {
      primary: '#4a4a4a',
      secondary: '#e5e5e5',
      accent: '#4a4a4a',
      background: '#ffffff',
      text: '#333333'
    },
    fonts: { heading: 'helvetica', body: 'helvetica' }
  },
  {
    id: 'creative',
    name: 'Kreativní',
    description: 'Hravý design pro freelancery',
    colors: {
      primary: '#8b5cf6',
      secondary: '#faf5ff',
      accent: '#ec4899',
      background: '#ffffff',
      text: '#374151'
    },
    fonts: { heading: 'helvetica', body: 'helvetica' }
  },
  {
    id: 'bold',
    name: 'Výrazná',
    description: 'Silné kontrasty, velké nadpisy',
    colors: {
      primary: '#000000',
      secondary: '#f5f5f5',
      accent: '#ef4444',
      background: '#ffffff',
      text: '#000000'
    },
    fonts: { heading: 'helvetica', body: 'helvetica' }
  },
  {
    id: 'simple',
    name: 'Jednoduchá',
    description: 'Základní čistý design',
    colors: {
      primary: '#333333',
      secondary: '#f9f9f9',
      accent: '#333333',
      background: '#ffffff',
      text: '#333333'
    },
    fonts: { heading: 'helvetica', body: 'helvetica' }
  }
];

export function getTemplateConfig(templateId: TemplateType): TemplateConfig {
  return templates.find(t => t.id === templateId) || templates[0];
}
