// Prevent app.ts from binding port 4000 during tests.
// With port 0, Node picks an ephemeral port; supertest uses its own port anyway.
process.env.BACKEND_PORT = "0";
