import type { LinkGroup } from '../types'

// Dina länkar. Grupperna visas inte på sidan men gör listan lättare att läsa.
export const LINKS: LinkGroup[] = [
  {
    group: 'Homelab',
    items: [
      {
        name: 'Home Assistant',
        logo: 'logo/homeassistant.svg',
        url: 'http://homeassistant.local:8123',
        icon: 'fa-solid fa-house',
      },
      {
        name: 'Grafana',
        url: 'http://grafana.com',
        icon: 'fa-solid fa-chart-line',
      },
      {
        name: 'HomePage',
        logo: 'logo/vite.svg',
        url: 'http://rental.kson.nu',
        icon: 'fa-solid fa-desktop',
      },
    ],
  },
  {
    group: 'Utveckling',
    items: [
      {
        name: 'GitHub',
        logo: 'logo/github.svg',
        bg: '#ffffff',
        url: 'https://github.com',
        icon: 'fa-brands fa-github',
      },
      {
        name: 'Supabase',
        logo: 'logo/supabase.svg',
        url: 'https://supabase.com',
        icon: 'fa-solid fa-database',
      },
    ],
  },
  {
    group: 'AI',
    items: [
      {
        name: 'Claude',
        logo: 'logo/claudecode.svg',
        url: 'https://claude.ai',
        icon: 'fa-solid fa-robot',
      },
      {
        name: 'ChatGPT',
        url: 'https://chatgpt.com',
        icon: 'fa-solid fa-comment-dots',
      },
    ],
  },
  {
    group: 'Media',
    items: [
      {
        name: 'YouTube',
        logo: 'logo/youtube.svg',
        url: 'https://youtube.com',
        icon: 'fa-brands fa-youtube',
      },
      {
        name: 'Twitch',
        logo: 'logo/twitch.svg',
        url: 'https://twitch.tv',
        icon: 'fa-brands fa-twitch',
      },
    ],
  },
  {
    group: 'Handla',
    items: [
      {
        name: 'Amazon',
        url: 'https://amazon.se',
        icon: 'fa-brands fa-amazon',
      },
      { name: 'Tradera', url: 'https://tradera.com', icon: 'fa-solid fa-tag' },
      {
        name: 'Blocket',
        url: 'https://blocket.se',
        icon: 'fa-solid fa-box-open',
      },
      {
        name: 'eBay',
        url: 'https://ebay.com',
        icon: 'fa-brands fa-ebay',
      },
    ],
  },
  {
    group: 'Bostad',
    items: [
      { name: 'Booli', url: 'https://booli.se', icon: 'fa-solid fa-key' },
      {
        name: 'Hemnet',
        url: 'https://hemnet.se',
        icon: 'fa-solid fa-house-chimney',
      },
    ],
  },
  {
    group: '3D-print',
    items: [
      {
        name: 'MakerWorld',
        url: 'https://makerworld.com',
        icon: 'fa-solid fa-cube',
      },
      {
        name: 'Thingiverse',
        logo: 'logo/thingiverse.svg',
        url: 'https://thingiverse.com',
        icon: 'fa-solid fa-print',
      },
    ],
  },
  {
    group: 'Jobb',
    items: [
      {
        name: 'LinkedIn',
        url: 'https://linkedin.com',
        icon: 'fa-brands fa-linkedin',
      },
      {
        name: 'Rootr',
        url: 'https://rootr.se',
        icon: 'fa-solid fa-briefcase',
      },
    ],
  },
  {
    group: 'Vardag',
    items: [
      {
        name: 'Outlook',
        url: 'https://hotmail.com',
        icon: 'fa-solid fa-envelope',
      },
      {
        name: 'SMHI',
        url: 'https://smhi.se',
        icon: 'fa-solid fa-cloud-sun',
      },
    ],
  },
]
