// Every key and link of the site lives here. An empty value turns that feature off and hides it, so the site works
// fully without any account. See docs/SETUP.md for how to get each value. Nothing here is secret: the GitHub client
// secret and the Lemon Squeezy API key stay in the Cloudflare Worker (worker/).
export const CONFIG = {
  // Public address of the site, used for the sitemap, share links and the "Made with" badge.
  siteUrl: 'https://educoppi.github.io/readme-editor/',
  repoUrl: 'https://github.com/educoppi/readme-editor',

  // Cloudflare Worker (worker/): GitHub sign-in, premium pack and product events. Example: 'https://readme-editor.<you>.workers.dev'
  workerUrl: '',
  // GitHub OAuth App client id (public). Publishing straight to GitHub needs it and workerUrl.
  githubClientId: '',

  // Premium: Lemon Squeezy checkout link for the Pro pack (license keys enabled on the product).
  checkoutUrl: '',
  proPrice: '$5',

  // Google AdSense. Only on the home page, templates, profile rating and guides; never in the editor.
  adsense: {
    client: '', // 'ca-pub-0000000000000000'
    slots: { home: '', templates: '', rate: '', guides: '' },
  },

  // Newsletter (Buttondown username): "Get new themes first".
  buttondownUser: '',

  // Cloudflare Web Analytics token (cookie-free page views).
  cfAnalyticsToken: '',

  // Support and custom work. Leave empty to hide.
  sponsorUrl: '', // e.g. https://github.com/sponsors/educoppi
  kofiUrl: '', // e.g. https://ko-fi.com/educoppi
  customOrderUrl: '', // a form or mailto: link for "Custom README, made for you"
  youtubeUrl: '',
}
