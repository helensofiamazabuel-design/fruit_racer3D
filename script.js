// --- CONFIGURACIÓN E INICIALIZACIÓN DE SCENA ---
const scene = new THREE.Scene();
scene.background = new THREE.Color(0xf3e5f5);
scene.fog = new THREE.FogExp2(0xf3e5f5, 0.015);

const camera = new THREE.PerspectiveCamera(60, window.innerWidth / window.innerHeight, 0.1, 1000);
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

// --- ILUMINACIÓN DETALLADA ---
const ambientLight = new THREE.AmbientLight(0xffffff, 0.6);
scene.add(ambientLight);

const dirLight = new THREE.DirectionalLight(0xfff59d, 1.2);
dirLight.position.set(20, 40, 20);
dirLight.castShadow = true;
dirLight.shadow.mapSize.width = 2048;
dirLight.shadow.mapSize.height = 2048;
dirLight.shadow.camera.near = 0.5;
dirLight.shadow.camera.far = 150;
const d = 30;
dirLight.shadow.camera.left = -d;
dirLight.shadow.camera.right = d;
dirLight.shadow.camera.top = d;
dirLight.shadow.camera.bottom = -d;
scene.add(dirLight);

// --- CONSTRUCCIÓN DEL CARRO-FRUTA (CARRO SANDÍA) ---
function createWatermelonCar() {
    const carGroup = new THREE.Group();

    // Cuerpo (Chasis Sandía)
    const bodyGeo = new THREE.SphereGeometry(1.5, 32, 16);
    bodyGeo.scale(1, 0.6, 1.8);
    const bodyMat = new THREE.MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.3 });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 1;
    body.castShadow = true;
    carGroup.add(body);

    // Interior de la sandía (Cabina roja)
    const cabinGeo = new THREE.SphereGeometry(1.1, 16, 16);
    cabinGeo.scale(0.8, 0.5, 1);
    const cabinMat = new THREE.MeshStandardMaterial({ color: 0xd50000, roughness: 0.8 });
    const cabin = new THREE.Mesh(cabinGeo, cabinMat);
    cabin.position.set(0, 1.3, -0.2);
    carGroup.add(cabin);

    // Ruedas (Rodajas de Lima)
    const wheelGeo = new THREE.CylinderGeometry(0.5, 0.5, 0.3, 24);
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x76ff03, roughness: 0.5 });
    const wheelPositions = [
        [-1.3, 0.5, 1.2],  // Delantera Izq
        [1.3, 0.5, 1.2],   // Delantera Der
        [-1.3, 0.5, -1.2], // Trasera Izq
        [1.3, 0.5, -1.2]   // Trasera Der
    ];

    carGroup.wheels = [];
    wheelPositions.forEach(pos => {
        const wheel = new THREE.Mesh(wheelGeo, wheelMat);
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(...pos);
        wheel.castShadow = true;
        carGroup.add(wheel);
        carGroup.wheels.push(wheel);
    });

    return carGroup;
}

const playerCar = createWatermelonCar();
scene.add(playerCar);

// --- CONSTRUCCIÓN DEL ENTORNO FRUTAL ---
// Pista
const trackGeo = new THREE.PlaneGeometry(20, 1000);
const trackMat = new THREE.MeshStandardMaterial({ color: 0xf8bbd0, roughness: 0.8 });
const track = new THREE.Mesh(trackGeo, trackMat);
track.rotation.x = -Math.PI / 2;
track.receiveShadow = true;
scene.add(track);

// Árboles Frutales en los laterales
const environmentGroup = new THREE.Group();
function createFruitTree(x, z) {
    const tree = new THREE.Group();
    // Tronco
    const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.3, 0.4, 3),
        new THREE.MeshStandardMaterial({ color: 0x5d4037 })
    );
    trunk.position.y = 1.5;
    trunk.castShadow = true;
    tree.add(trunk);

    // Copa (Naranja)
    const leaves = new THREE.Mesh(
        new THREE.SphereGeometry(1.8, 16, 16),
        new THREE.MeshStandardMaterial({ color: 0x43a047 })
    );
    leaves.position.y = 3.5;
    leaves.castShadow = true;
    tree.add(leaves);

    // Frutas en el árbol
    for(let i = 0; i < 3; i++) {
        const fruit = new THREE.Mesh(
            new THREE.SphereGeometry(0.3, 8, 8),
            new THREE.MeshStandardMaterial({ color: 0xff9800 })
        );
        fruit.position.set(
            (Math.random() - 0.5) * 2,
            3 + Math.random(),
            (Math.random() - 0.5) * 2
        );
        tree.add(fruit);
    }

    tree.position.set(x, 0, z);
    return tree;
}

for (let z = -200; z < 200; z += 15) {
    environmentGroup.add(createFruitTree(-14, z));
    environmentGroup.add(createFruitTree(14, z));
}
scene.add(environmentGroup);

// --- GESTIÓN DE OBSTÁCULOS (FRUTAS EN LA PISTA) ---
const obstacles = [];
function createObstacle() {
    const isOrange = Math.random() > 0.5;
    const radius = 1 + Math.random() * 0.5;
    const geo = new THREE.SphereGeometry(radius, 16, 16);
    const mat = new THREE.MeshStandardMaterial({ 
        color: isOrange ? 0xff6d00 : 0xffeb3b, 
        roughness: 0.4 
    });
    
    const obs = new THREE.Mesh(geo, mat);
    obs.castShadow = true;
    obs.position.x = (Math.random() - 0.5) * 14;
    obs.position.z = playerCar.position.z - 100 - Math.random() * 50;
    obs.position.y = radius;
    obs.radius = radius;
    
    scene.add(obs);
    obstacles.push(obs);
}

// Spawner inicial
for(let i = 0; i < 8; i++) createObstacle();

// --- LÓGICA DE CONTROL Y CONTROLES ---
const keys = { Left: false, Right: false };
window.addEventListener('keydown', e => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.Left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.Right = true;
});
window.addEventListener('keyup', e => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys.Left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys.Right = false;
});

// --- ESTADO DEL JUEGO ---
let score = 0;
let speed = 0.6;
let isGameOver = false;

function checkCollisions() {
    const playerBox = new THREE.Box3().setFromObject(playerCar);
    
    for (let i = 0; i < obstacles.length; i++) {
        const obs = obstacles[i];
        const obsBox = new THREE.Box3().setFromObject(obs);
        
        if (playerBox.intersectsBox(obsBox)) {
            endGame();
            break;
        }
    }
}

function endGame() {
    isGameOver = true;
    document.getElementById('final-score').innerText = Math.floor(score);
    document.getElementById('game-over-screen').classList.remove('hidden');
}

function resetGame() {
    isGameOver = false;
    score = 0;
    speed = 0.6;
    playerCar.position.set(0, 0, 0);
    
    obstacles.forEach(obs => scene.remove(obs));
    obstacles.length = 0;
    for(let i = 0; i < 8; i++) createObstacle();
    
    document.getElementById('game-over-screen').classList.add('hidden');
}

document.getElementById('restart-btn').addEventListener('click', resetGame);

// --- BUCLE PRINCIPAL DE RENDERS (ANIMACIÓN) ---
function animate() {
    requestAnimationFrame(animate);

    if (!isGameOver) {
        // Movimiento Longitudinal (Avance del juego)
        playerCar.position.z -= speed;
        speed += 0.0001; // Aceleración progresiva
        score += speed * 0.5;

        // Movimiento Lateral
        if (keys.Left && playerCar.position.x > -7) {
            playerCar.position.x -= 0.2;
            playerCar.rotation.z = 0.1;
        } else if (keys.Right && playerCar.position.x < 7) {
            playerCar.position.x += 0.2;
            playerCar.rotation.z = -0.1;
        } else {
            playerCar.rotation.z = 0;
        }

        // Animación de rotación de ruedas
        playerCar.wheels.forEach(w => w.rotation.x -= speed);

        // Cámara de seguimiento
        camera.position.set(playerCar.position.x * 0.3, playerCar.position.y + 5, playerCar.position.z + 12);
        camera.lookAt(playerCar.position.x, playerCar.position.y + 1, playerCar.position.z - 5);

        // Reciclaje de Obstáculos
        obstacles.forEach(obs => {
            obs.rotation.x -= 0.05; // Efecto de rodar
            if (obs.position.z > camera.position.z) {
                obs.position.z = playerCar.position.z - 120 - Math.random() * 30;
                obs.position.x = (Math.random() - 0.5) * 14;
            }
        });

        // Reciclaje de Entorno (Pista infinita)
        if (playerCar.position.z < environmentGroup.position.z - 50) {
            environmentGroup.position.z -= 50;
            track.position.z -= 50;
        }

        checkCollisions();

        // Actualizar HUD
        document.getElementById('score').innerText = Math.floor(score);
        document.getElementById('speed').innerText = Math.floor(speed * 100);
    }

    renderer.render(scene, camera);
}

// Ajuste Responsive al cambiar tamaño de pantalla
window.addEventListener('resize', () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// Arrancar loop
animate();