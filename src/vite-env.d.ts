interface ImportMetaEnv {
  // Where the API is, like http://localhost:6004. Without it, pages use sample data.
  readonly VITE_API_URL?: string;
  // A firm's portal, like https://{subdomain}.example.com/login. Without it, a page stands in for the portal.
  readonly VITE_PORTAL_URL?: string;
}
