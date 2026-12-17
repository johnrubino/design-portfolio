exports.POST = async function POST(request) {
  const studio = await import('../beta/api/studio.js');
  return studio.POST(request);
};
