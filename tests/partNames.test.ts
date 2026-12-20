import assert from 'node:assert/strict';
import { test } from 'node:test';
import * as THREE from 'three';
import { partId, partName, partSide, partTitle } from '@/lib/partNames';

test('a part gets the same id however its name is written', () => {
  assert.equal(partId('Gluteus maximus muscle.r'), 'gluteus_maximus_muscle_r');
  assert.equal(partId('Diaphragm'), 'diaphragm');
  assert.equal(partId("Central canal'"), 'central_canal');
  assert.equal(partId('(Anterior tibial node).l'), 'anterior_tibial_node_l');
  assert.equal(partId('Liver segment (II) '), 'liver_segment_ii');
  assert.equal(partId('Art cart of humerus head\u200b.r'), 'art_cart_of_humerus_head_r');
});

test('the side comes from the end of the name only', () => {
  assert.equal(partSide('Kidney.l'), 'left');
  assert.equal(partSide('Kidney.r '), 'right');
  assert.equal(partSide('Superior lobe of right lung'), null);
  assert.equal(partSide('Vertebral art.right'), null);
});

/** What the model loader makes of one part: a mesh, or a group of pieces. */
function loaded(name: string, pieces: string[]): THREE.Mesh[] {
  const region = new THREE.Group();
  region.name = 'Liver_-_hepatobiliary';
  region.userData.name = 'Liver - hepatobiliary';
  if (pieces.length === 0) {
    const mesh = new THREE.Mesh();
    mesh.name = THREE.PropertyBinding.sanitizeNodeName(name);
    mesh.userData.name = name;
    region.add(mesh);
    return [mesh];
  }
  const part = new THREE.Group();
  part.name = THREE.PropertyBinding.sanitizeNodeName(name);
  part.userData.name = name;
  region.add(part);
  return pieces.map((pieceName) => {
    const mesh = new THREE.Mesh();
    mesh.name = pieceName;
    part.add(mesh);
    return mesh;
  });
}

test('every piece of a part carries the name of the part', () => {
  const pieces = loaded('Angular gyrus.l', ['Angular_gyruslMesh', 'Angular_gyruslMesh_1']);
  assert.deepEqual(pieces.map(partName), ['Angular gyrus.l', 'Angular gyrus.l']);
});

test('a part made of one mesh keeps its own name, not that of its group', () => {
  assert.deepEqual(loaded('Gallbladder', []).map(partName), ['Gallbladder']);
});

test('titles read like plain names', () => {
  assert.equal(partTitle('Angular gyrus.l'), 'Angular gyrus (left)');
  assert.equal(partTitle('Diaphragm'), 'Diaphragm');
  assert.equal(partTitle('(Fibular node).r'), 'Fibular node (right)');
  assert.equal(partTitle('Thyrohyoid muscle.el'), 'Thyrohyoid muscle (left)');
  assert.equal(partTitle("Central canal'"), 'Central canal');
  assert.equal(partTitle(' annulus  fibrosus C2 C3'), 'Annulus fibrosus C2 C3');
  assert.equal(partTitle('Left posterior lateral segment of liver (II)'), 'Left posterior lateral segment of liver (II)');
});

test('shapes nobody has named have no title', () => {
  assert.equal(partTitle('?x.r'), null);
  assert.equal(partTitle('????????'), null);
});

test('names that read badly in the models are reworded', () => {
  assert.equal(partTitle('Lat_Fis-post.l'), 'Lateral sulcus (posterior branch) (left)');
  assert.equal(partTitle('Cruciform ligaments or 1st toe.r'), 'Cruciform ligaments of 1st toe (right)');
  assert.equal(partTitle('Bucinator node.l'), 'Buccinator node (left)');
  assert.equal(partTitle('Superficial transverse metacarpal lig.'), 'Superficial transverse metacarpal ligament');
  assert.equal(partTitle('Posterior lateral nasal branches of sphenopalatine artery..r'), 'Posterior lateral nasal branches of sphenopalatine artery (right)');
  assert.equal(partTitle("Inferior vein of left ventricle (//Posterior '')"), 'Inferior vein of left ventricle (posterior)');
  assert.equal(partTitle('Rectus sheath (Anterior leaf overlay).r'), 'Rectus sheath (Anterior leaf) (right)');
  assert.equal(partTitle('Annular ligament(A1) of 1st finger.r'), 'Annular ligament (A1) of 1st finger (right)');
});
