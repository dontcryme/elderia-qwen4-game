// node tools/inspect_glb.mjs a.glb  → 받은 에셋 합격 여부. 렌더링 전에 반드시 실행
import { NodeIO } from '@gltf-transform/core'; import { ALL_EXTENSIONS } from '@gltf-transform/extensions'; import fs from 'node:fs';
for (const f of process.argv.slice(2)) {
  let doc; try { doc = await new NodeIO().registerExtensions(ALL_EXTENSIONS).read(f); } catch (e) { console.log(f, '읽기 실패(압축이면 gltf-transform copy로 풀 것):', e.message); process.exitCode = 1; continue; }
  const r = doc.getRoot(); let tri = 0, skinned = 0;
  for (const m of r.listMeshes()) for (const p of m.listPrimitives()) { tri += (p.getIndices() || p.getAttribute('POSITION')).getCount() / 3; if (p.getAttribute('JOINTS_0')) skinned++; }
  console.log(JSON.stringify({ file: f, MB: +(fs.statSync(f).size / 1e6).toFixed(2), triangles: Math.round(tri), meshes: r.listMeshes().length, materials: r.listMaterials().map((m) => m.getName()), textures: r.listTextures().map((t) => (t.getSize() || []).join('x')), skinnedPrimitives: skinned, joints: r.listSkins()[0]?.listJoints().map((j) => j.getName()) || [], animations: r.listAnimations().map((a) => a.getName()) }, null, 1));
  console.log(skinned ? '→ 리깅됨: joints 이름으로 map.json을 만든다' : '→ 리깅 없음: Mixamo 자동 리깅 또는 Blender 리깅 필요');
}
