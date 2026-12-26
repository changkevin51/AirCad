import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial } from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import type { Entity } from './sketch';
import { solidMeshes } from './solid-mesh';

export async function exportGlb(entities: readonly Entity[]) {
  const meshes = solidMeshes(entities);
  const group = new Group();
  const material = new MeshStandardMaterial({ color: 0x528bc6, metalness: 0.15, roughness: 0.55 });
  let triangles = 0;
  try {
    for (const { id, faces } of meshes) {
      // AirCAD uses Z-up millimetres. glTF uses Y-up metres.
      const positions = new Float32BufferAttribute(
        faces.flatMap(face => face.flatMap(p => [p.x / 1000, p.z / 1000, -p.y / 1000])), 3,
      );
      const geometry = new BufferGeometry();
      geometry.setAttribute('position', positions);
      const part = new Mesh(geometry, material);
      part.name = id;
      group.add(part);
      geometry.computeVertexNormals();
      const normals = geometry.getAttribute('normal');
      for (let i = 0; i < normals.count; i += 3) {
        const magnitude = Math.hypot(normals.getX(i), normals.getY(i), normals.getZ(i));
        if (!Number.isFinite(magnitude) || !magnitude) throw new Error('A face collapses at GLB precision');
      }
      triangles += faces.length;
    }
    const buffer = await new GLTFExporter().parseAsync(group, { binary: true });
    if (!(buffer instanceof ArrayBuffer)) throw new Error('Expected binary glTF');
    return { buffer, solids: meshes.length, triangles, skipped: entities.length - meshes.length };
  } finally {
    for (const child of group.children) (child as Mesh).geometry.dispose();
    material.dispose();
  }
}
