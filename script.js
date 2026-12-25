(() => {
  'use strict';
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  function hidePreloader() {
    const loader = $('#preloader');
    if (!loader) return;
    loader.classList.add('is-hidden');
    document.body.classList.remove('loading');
    window.setTimeout(() => loader.remove(), 1000);
  }

  // O site nunca fica preso na abertura, mesmo se uma biblioteca ou o modelo 3D falhar.
  document.body.classList.add('loading');
  window.addEventListener('load', () => window.setTimeout(hidePreloader, 450), { once: true });
  window.setTimeout(hidePreloader, 3500);

  const header = $('#header');
  const progress = $('#pageProgress');
  const menuToggle = $('#menuToggle');
  const nav = $('#mainNav');
  const updateScroll = () => {
    const y = window.scrollY || 0;
    if (header) header.classList.toggle('scrolled', y > 35);
    if (progress) {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      progress.style.width = `${max > 0 ? (y / max) * 100 : 0}%`;
    }
  };
  window.addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();

  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');
      menuToggle.classList.toggle('active', open);
      menuToggle.setAttribute('aria-expanded', String(open));
    });
    $$('a', nav).forEach(link => link.addEventListener('click', () => {
      nav.classList.remove('open'); menuToggle.classList.remove('active'); menuToggle.setAttribute('aria-expanded', 'false');
    }));
  }

  // Entradas suaves das seções.
  const revealTargets = $$('.intro-grid, .feature-image, .section-heading, .route-card, .manifesto-content, .gallery-grid, .contact-panel');
  revealTargets.forEach(el => el.classList.add('reveal'));
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add('visible'); observer.unobserve(entry.target); }
    }), { threshold: 0.12 });
    revealTargets.forEach(el => observer.observe(el));
  } else revealTargets.forEach(el => el.classList.add('visible'));

  $('#year').textContent = new Date().getFullYear();

  // Configure aqui o WhatsApp da empresa, somente números com código do país.
  const WHATSAPP_NUMBER = '5500000000000'; // Exemplo: 5585999999999
  const whatsappButton = $('#whatsappButton');
  if (whatsappButton) {
    if (WHATSAPP_NUMBER !== '5500000000000') whatsappButton.href = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent('Olá! Gostaria de saber mais sobre os passeios de buggy na Taíba.')}`;
    else whatsappButton.addEventListener('click', event => { event.preventDefault(); alert('Configure o número oficial do WhatsApp no arquivo script.js antes de publicar.'); });
  }

  // Cena 3D: o GLB é opcional para que a página continue funcionando se o arquivo não existir.
  const canvas = $('#buggyCanvas');
  if (!canvas || !window.THREE) return;
  let renderer, scene, camera, rig, modelRoot, mixer, animationFrame = 0;
  let pointerX = 0, pointerY = 0, scrollFactor = 0, clock;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  try {
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
    renderer.setSize(canvas.clientWidth || canvas.parentElement.clientWidth, canvas.clientHeight || canvas.parentElement.clientHeight, false);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
    camera.position.set(5.8, 3.4, 7.4);
    rig = new THREE.Group(); scene.add(rig);
    scene.add(new THREE.HemisphereLight(0xe9f4f4, 0x6d5032, 2.0));
    const key = new THREE.DirectionalLight(0xffe1b0, 3.2); key.position.set(4, 7, 5); scene.add(key);
    const fill = new THREE.DirectionalLight(0x9bd7e4, 1.8); fill.position.set(-5, 3, -4); scene.add(fill);
    const rim = new THREE.DirectionalLight(0xffffff, 2.2); rim.position.set(0, 5, -7); scene.add(rim);
    const ground = new THREE.Mesh(new THREE.CircleGeometry(3.1, 64), new THREE.MeshBasicMaterial({ color: 0x071e27, transparent: true, opacity: 0.22 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -0.035; ground.scale.set(1.5, .72, 1); rig.add(ground);
    clock = new THREE.Clock();

    const resize = () => {
      if (!renderer || !camera) return;
      const w = Math.max(1, canvas.clientWidth || canvas.parentElement.clientWidth);
      const h = Math.max(1, canvas.clientHeight || canvas.parentElement.clientHeight);
      renderer.setSize(w, h, false); camera.aspect = w / h;
      camera.fov = window.innerWidth < 640 ? 39 : 34; camera.updateProjectionMatrix();
      if (window.innerWidth < 640) camera.position.set(5.2, 3.7, 8.2);
      else camera.position.set(5.8, 3.4, 7.4);
      camera.lookAt(0, 0.9, 0);
    };
    window.addEventListener('resize', resize, { passive: true }); resize();

    if (window.THREE.GLTFLoader) {
      const loader = new THREE.GLTFLoader();
      loader.load('assets/dune_buggy.glb', gltf => {
        modelRoot = gltf.scene;
        modelRoot.traverse(obj => {
          if (obj.isMesh) {
            obj.castShadow = true; obj.receiveShadow = true;
            if (obj.material) {
              const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
              mats.forEach(mat => { if (mat.map) mat.map.encoding = THREE.sRGBEncoding; if ('metalness' in mat) mat.metalness = Math.min(mat.metalness, .72); });
            }
          }
        });
        const bounds = new THREE.Box3().setFromObject(modelRoot);
        const size = new THREE.Vector3(); const center = new THREE.Vector3();
        bounds.getSize(size); bounds.getCenter(center);
        const maxDim = Math.max(size.x, size.y, size.z) || 1;
        const scale = 4.8 / maxDim;
        modelRoot.scale.setScalar(scale);
        modelRoot.position.set(-center.x * scale, -bounds.min.y * scale, -center.z * scale);
        rig.add(modelRoot);
        const normalized = new THREE.Box3().setFromObject(modelRoot);
        const normalizedCenter = new THREE.Vector3(); normalized.getCenter(normalizedCenter);
        // Ajusta a altura do centro visual sem alterar a escala original do modelo.
        modelRoot.position.y -= normalizedCenter.y - (size.y * scale * .48);
        if (gltf.animations && gltf.animations.length) {
          mixer = new THREE.AnimationMixer(modelRoot);
          gltf.animations.forEach(clip => mixer.clipAction(clip).play());
        }
      }, undefined, error => console.warn('Não foi possível carregar assets/dune_buggy.glb. O restante do site continua funcionando.', error));
    } else console.warn('GLTFLoader não foi carregado. Verifique a conexão e as bibliotecas do index.html.');

    const animate = () => {
      animationFrame = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      const delta = Math.min(clock.getDelta(), .05);
      if (mixer) mixer.update(delta);
      if (rig && !reducedMotion) {
        rig.position.y = Math.sin(elapsed * 1.35) * .035 - scrollFactor * .09;
        rig.rotation.y = pointerX * .13 + Math.sin(elapsed * .35) * .035;
        rig.rotation.x = pointerY * .045;
        rig.rotation.z = -pointerX * .025;
      }
      renderer.render(scene, camera);
    };
    if (!reducedMotion) {
      window.addEventListener('pointermove', event => {
        pointerX = (event.clientX / window.innerWidth - .5) * 2;
        pointerY = (event.clientY / window.innerHeight - .5) * 2;
      }, { passive: true });
      window.addEventListener('scroll', () => { scrollFactor = Math.min(1, window.scrollY / Math.max(1, window.innerHeight)); }, { passive: true });
    }
    animate();
    window.addEventListener('pagehide', () => {
      if (animationFrame) cancelAnimationFrame(animationFrame);
      if (renderer) renderer.dispose();
    }, { once: true });
  } catch (error) {
    console.error('Falha ao iniciar a cena 3D. O site permanece disponível.', error);
    if (renderer) renderer.dispose();
  }
})();
