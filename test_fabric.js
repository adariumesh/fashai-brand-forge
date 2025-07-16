try {
  const fabric = require('fabric');
  console.log('Available exports from fabric:', Object.keys(fabric));
  console.log('fabric.Canvas exists:', typeof fabric.Canvas);
  console.log('fabric.Rect exists:', typeof fabric.Rect);
  console.log('fabric.Image exists:', typeof fabric.Image);
  console.log('fabric.FabricImage exists:', typeof fabric.FabricImage);
  console.log('fabric.FabricObject exists:', typeof fabric.FabricObject);
} catch (e) {
  console.error('Error:', e.message);
}