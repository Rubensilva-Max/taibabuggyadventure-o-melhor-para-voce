(() => {
  'use strict';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  // PRELOADER
  function hidePreloader() {
    const loader = $('#preloader');

    if (!loader) return;

    loader.classList.add('is-hidden');
    document.body.classList.remove('loading');

    window.setTimeout(() => loader.remove(), 1000);
  }

  document.body.classList.add('loading');

  window.addEventListener('load', () => {
    window.setTimeout(hidePreloader, 450);
  }, { once: true });

  // Proteção caso algum recurso externo não carregue.
  window.setTimeout(hidePreloader, 3500);

  // CABEÇALHO E PROGRESSO DA PÁGINA
  const header = $('#header');
  const progress = $('#pageProgress');
  const menuToggle = $('#menuToggle');
  const nav = $('#mainNav');

  const updateScroll = () => {
    const y = window.scrollY || 0;

    if (header) {
      header.classList.toggle('scrolled', y > 35);
    }

    if (progress) {
      const max =
        document.documentElement.scrollHeight - window.innerHeight;

      progress.style.width =
        `${max > 0 ? (y / max) * 100 : 0}%`;
    }
  };

  window.addEventListener('scroll', updateScroll, { passive: true });
  updateScroll();

  // MENU MOBILE
  if (menuToggle && nav) {
    menuToggle.addEventListener('click', () => {
      const open = nav.classList.toggle('open');

      menuToggle.classList.toggle('active', open);
      menuToggle.setAttribute('aria-expanded', String(open));
    });

    $$('a', nav).forEach(link => {
      link.addEventListener('click', () => {
        nav.classList.remove('open');
        menuToggle.classList.remove('active');
        menuToggle.setAttribute('aria-expanded', 'false');
      });
    });
  }

  // ANIMAÇÕES DE ENTRADA
  const revealTargets = $$(
    '.intro-grid, .feature-image, .section-heading, .route-card, .manifesto-content, .gallery-grid, .contact-panel'
  );

  revealTargets.forEach(el => {
    el.classList.add('reveal');
  });

  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, {
      threshold: 0.12
    });

    revealTargets.forEach(el => observer.observe(el));

  } else {
    revealTargets.forEach(el => {
      el.classList.add('visible');
    });
  }

  // ANO AUTOMÁTICO
  const year = $('#year');

  if (year) {
    year.textContent = new Date().getFullYear();
  }

  // WHATSAPP DA EMPRESA
  const WHATSAPP_NUMBER = '558597204227';

  const whatsappButton = $('#whatsappButton');

  if (whatsappButton) {
    const message =
      'Olá! Gostaria de saber mais sobre os passeios de buggy na Taíba.';

    whatsappButton.href =
      `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  }

  // CENA 3D
  const canvas = $('#buggyCanvas');

  if (!canvas || !window.THREE) {
    console.warn('Three.js não foi carregado. O site continuará funcionando.');
    return;
  }

  let renderer;
  let scene;
  let camera;
  let rig;
  let modelRoot;
  let mixer;
  let animationFrame = 0;
  let clock;

  let pointerX = 0;
  let pointerY = 0;
  let scrollFactor = 0;

  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  try {

    // RENDERIZADOR
    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true
    });

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 1.7)
    );

    renderer.setSize(
      canvas.clientWidth || canvas.parentElement.clientWidth,
      canvas.clientHeight || canvas.parentElement.clientHeight,
      false
    );

    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;

    // CENA
    scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(
      34,
      1,
      0.1,
      100
    );

    camera.position.set(5.8, 3.4, 7.4);

    // GRUPO DO BUGGY
    rig = new THREE.Group();
    scene.add(rig);

    // ILUMINAÇÃO
    const ambient = new THREE.HemisphereLight(
      0xe9f4f4,
      0x6d5032,
      2
    );

    scene.add(ambient);

    const keyLight = new THREE.DirectionalLight(
      0xffe1b0,
      3.2
    );

    keyLight.position.set(4, 7, 5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(
      0x9bd7e4,
      1.8
    );

    fillLight.position.set(-5, 3, -4);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(
      0xffffff,
      2.2
    );

    rimLight.position.set(0, 5, -7);
    scene.add(rimLight);

    // SOMBRA NO CHÃO
    const ground = new THREE.Mesh(
      new THREE.CircleGeometry(3.1, 64),
      new THREE.MeshBasicMaterial({
        color: 0x071e27,
        transparent: true,
        opacity: 0.22
      })
    );

    ground.rotation.x = -Math.PI / 2;
    ground.position.y = -0.035;
    ground.scale.set(1.5, 0.72, 1);

    rig.add(ground);

    clock = new THREE.Clock();

    // AJUSTE DE TAMANHO E CÂMERA
    const resize = () => {
      if (!renderer || !camera) return;

      const width = Math.max(
        1,
        canvas.clientWidth || canvas.parentElement.clientWidth
      );

      const height = Math.max(
        1,
        canvas.clientHeight || canvas.parentElement.clientHeight
      );

      renderer.setSize(width, height, false);

      camera.aspect = width / height;

      camera.fov = window.innerWidth < 640 ? 39 : 34;
      camera.updateProjectionMatrix();

      if (window.innerWidth < 640) {
        camera.position.set(5.2, 3.7, 8.2);
      } else {
        camera.position.set(5.8, 3.4, 7.4);
      }

      camera.lookAt(0, 0.9, 0);
    };

    window.addEventListener('resize', resize, {
      passive: true
    });

    resize();

    // CARREGAMENTO DO BUGGY REAL
    if (window.THREE.GLTFLoader) {
      const loader = new THREE.GLTFLoader();

      loader.load(
        'assets/dune_buggy.glb',

        gltf => {
          modelRoot = gltf.scene;

          modelRoot.traverse(obj => {
            if (!obj.isMesh) return;

            obj.castShadow = true;
            obj.receiveShadow = true;

            if (obj.material) {
              const materials = Array.isArray(obj.material)
                ? obj.material
                : [obj.material];

              materials.forEach(mat => {
                if (mat.map) {
                  mat.map.encoding = THREE.sRGBEncoding;
                }

                if ('metalness' in mat) {
                  mat.metalness = Math.min(mat.metalness, 0.72);
                }
              });
            }
          });

          // DIMENSÕES DO MODELO
          const bounds = new THREE.Box3().setFromObject(modelRoot);

          const size = new THREE.Vector3();
          const center = new THREE.Vector3();

          bounds.getSize(size);
          bounds.getCenter(center);

          const maxDimension = Math.max(
            size.x,
            size.y,
            size.z
          ) || 1;

          // NORMALIZAÇÃO
          const scale = 4.8 / maxDimension;

          modelRoot.scale.setScalar(scale);

          modelRoot.position.set(
            -center.x * scale,
            -bounds.min.y * scale,
            -center.z * scale
          );

          rig.add(modelRoot);

          // AJUSTE VISUAL DA ALTURA
          const normalizedBounds =
            new THREE.Box3().setFromObject(modelRoot);

          const normalizedCenter = new THREE.Vector3();

          normalizedBounds.getCenter(normalizedCenter);

          modelRoot.position.y -=
            normalizedCenter.y - (size.y * scale * 0.48);

          // ANIMAÇÕES DO PRÓPRIO MODELO, SE EXISTIREM
          if (gltf.animations && gltf.animations.length) {
            mixer = new THREE.AnimationMixer(modelRoot);

            gltf.animations.forEach(clip => {
              mixer.clipAction(clip).play();
            });
          }

          console.log('Buggy 3D carregado com sucesso!');
        },

        undefined,

        error => {
          console.warn(
            'Não foi possível carregar assets/dune_buggy.glb.',
            error
          );
        }
      );

    } else {
      console.warn('GLTFLoader não foi carregado.');
    }

    // MOVIMENTO
    const animate = () => {
      animationFrame = requestAnimationFrame(animate);

      const delta = Math.min(clock.getDelta(), 0.05);
      const elapsed = clock.elapsedTime;

      if (mixer) {
        mixer.update(delta);
      }

      if (rig && !reducedMotion) {
        rig.position.y =
          Math.sin(elapsed * 1.35) * 0.035 -
          scrollFactor * 0.09;

        rig.rotation.y =
          pointerX * 0.13 +
          Math.sin(elapsed * 0.35) * 0.035;

        rig.rotation.x = pointerY * 0.045;
        rig.rotation.z = -pointerX * 0.025;
      }

      renderer.render(scene, camera);
    };

    // INTERAÇÃO COM O MOUSE
    if (!reducedMotion) {
      window.addEventListener('pointermove', event => {
        pointerX =
          (event.clientX / window.innerWidth - 0.5) * 2;

        pointerY =
          (event.clientY / window.innerHeight - 0.5) * 2;
      }, { passive: true });

      window.addEventListener('scroll', () => {
        scrollFactor = Math.min(
          1,
          window.scrollY / Math.max(1, window.innerHeight)
        );
      }, { passive: true });
    }

    animate();

    // LIMPEZA AO SAIR DA PÁGINA
    window.addEventListener('pagehide', () => {
      if (animationFrame) {
        cancelAnimationFrame(animationFrame);
      }

      if (renderer) {
        renderer.dispose();
      }
    }, { once: true });

  } catch (error) {
    console.error(
      'Falha ao iniciar a cena 3D. O restante do site continua disponível.',
      error
    );

    if (renderer) {
      renderer.dispose();
    }
  }

})();
