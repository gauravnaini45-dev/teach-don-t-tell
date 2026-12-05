import { createApiApp } from '../server/createApiApp.ts';

const app = createApiApp({ mountRootFallback: true });

export default app;
