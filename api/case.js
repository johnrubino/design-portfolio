// Vercel runs the root functions as CommonJS. The beta is an ES module package.
exports.GET = async function GET(request) {
  const handler = await import('../beta/api/case.js');
  return handler.GET(request);
};
exports.POST = async function POST(request) {
  const handler = await import('../beta/api/case.js');
  return handler.POST(request);
};
