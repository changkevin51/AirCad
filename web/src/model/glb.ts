import { BufferGeometry, Float32BufferAttribute, Group, Mesh, MeshStandardMaterial } from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import type { Entity } from './sketch';
import { solidMeshes } from './solid-mesh';

export async function exportGlb(entities: readonly Entity[]) {
  const meshes = solidMeshes(entities);
  const group = new Group();
  const material = new MeshStandardMaterial({ color: 0x528bc6, metalness: 0.15, roughness: 0.55 });
  const geometries = new Map<string, BufferGeometry>();
  let triangles = 0;
  try {
    for (const { body, faces } of meshes) {
      // AirCAD uses Z-up millimetres. glTF uses Y-up metres.
      const origin = faces[0][0];
      const positions = new Float32BufferAttribute(
        faces.flatMap(face => face.flatMap(p => [
          (p.x - origin.x) / 1000, (p.z - origin.z) / 1000, (origin.y - p.y) / 1000,
        ])), 3,
      );
      // Match ordered vertices at file precision, preserving winding and hard edges.
      const key = positions.array.join(',');
      let geometry = geometries.get(key);
      if (!geometry) {
        geometry = new BufferGeometry();
        geometries.set(key, geometry);
        geometry.setAttribute('position', positions);
        geometry.computeVertexNormals();
        const normals = geometry.getAttribute('normal');
        for (let i = 0; i < normals.count; i += 3) {
          const magnitude = Math.hypot(normals.getX(i), normals.getY(i), normals.getZ(i));
          if (!Number.isFinite(magnitude) || !magnitude) throw new Error('A face collapses at GLB precision');
        }
      }
      const part = new Mesh(geometry, material);
      part.name = body.id;
      part.position.set(origin.x / 1000, origin.z / 1000, -origin.y / 1000);
      if (!part.position.toArray().every(v => Number.isFinite(Math.fround(v)))) {
        throw new Error('Invalid GLB part position');
      }
      group.add(part);
      triangles += faces.length;
    }
    const buffer = await new GLTFExporter().parseAsync(group, { binary: true });
    if (!(buffer instanceof ArrayBuffer)) throw new Error('Expected binary glTF');
    return { buffer, solids: meshes.length, triangles, skipped: entities.length - meshes.length };
  } finally {
    for (const geometry of geometries.values()) geometry.dispose();
    material.dispose();
  }
}
