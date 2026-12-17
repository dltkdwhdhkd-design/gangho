// IN8 창호와 IN1 장식. 무늬와 조명 재질은 방을 옮겨도 다시 쓴다.
const windows = ['lattice', 'blind', 'moon', 'doors', 'wide', 'awning'];
const ornaments = ['disc', 'plaque', 'landscape', 'ink', 'couplets', 'display'];
export const WALL_ART = [
  ...windows.flatMap(n => ['in_' + n, 'in_' + n + '_light']),
  ...ornaments.map(n => 'in_' + n),
];

const materials = new Map();
export function hangPanel(T, group, q, tex, glow, hs, zs) {
  let mat = materials.get(q.panel);
  if (!mat) {
    const map = tex('in_' + q.panel);
    if (!map) return false;
    mat = new T.MeshLambertMaterial({ map, alphaTest: .45 });
    if (windows.includes(q.panel)) {
      const light = tex('in_' + q.panel + '_light');
      if (light) {
        mat.emissive.setHex(0xffcf80);
        mat.emissiveMap = light;
        mat.userData.lattice = true;
        glow.push(mat);
      }
    }
    materials.set(q.panel, mat);
  }
  const {width, height} = mat.map.image;
  const w = q.width, h = w * height / width;
  const mesh = new T.Mesh(new T.PlaneGeometry(w, h * hs), mat);
  mesh.rotation.y = q.rot * Math.PI / 2;
  mesh.position.set(q.x + Math.sin(mesh.rotation.y) * .8, (q.z + h / 2) * hs,
                    (q.y + Math.cos(mesh.rotation.y) * .8) * zs);
  mesh.userData.flat = true;
  mesh.receiveShadow = true;
  group.add(mesh);
  return true;
}
