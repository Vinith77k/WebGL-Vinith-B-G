# ASHENFALL – The Last Hunt

A modular Three.js / WebGL action-RPG prototype featuring articulated 3D characters, multi-state dragon AI (chase, fire breath, flying bombardment, ground slam), combat effects, quests, and two bosses.

## How to Run Locally

ES modules require a local HTTP server:

```bash
# Python
python3 -m http.server 8080

# or Node.js
npx serve .
```

Then open `http://localhost:8080` in your browser.

## Swapping in Realistic 3D Assets

Place licensed `.glb` models inside `assets/models/` and load them with `GLTFLoader` inside `src/player.js` and `src/dragon.js`:

```js
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const loader = new GLTFLoader();
loader.load('assets/models/warrior.glb', (gltf) => {
  this.group.add(gltf.scene);
});
```
