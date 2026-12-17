// Vercel runs the root functions as CommonJS. The beta is an ES module package.
exports.POST = async function POST(request) {
  const handler = await import('../beta/api/creature.js');
  return handler.POST(request);
};
