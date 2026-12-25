(() => {
  'use strict';

  const WHATSAPP_NUMBER = '558597204227';

  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

  // PRELOADER
  // Um erro no modelo 3D nunca deve bloquear a abertura do site.

  const preloader = $('#preloader');
  let preloaderHidden = false;

  function hidePreloader() {
    if (preloaderHidden) return;

    preloaderHidden = true;

    if (preloader) {
      preloader.classList.add('is-hidden');
      window.setTimeout(() => preloader.remove(), 850);
    }

    document.body.classList.remove('is-loading');
  }

  document.addEventListener(
    'DOMContentLoaded',
    () => window.setTimeout(hidePreloader, 650),
    { once: true }
  );

  window.addEventListener(
    'load',
    () => window.setTimeout(hidePreloader, 250),
    { once: true }
  );

  // Proteção contra carregamento infinito.
  window.setTimeout(hidePreloader, 2600);


  // LOGO
  // Avisa caso a imagem não tenha sido enviada corretamente.

  $$('.brand-logo').forEach(img => {
    img.addEventListener('error', () => {
      const seal = img.closest('.brand-seal');

      if (seal) seal.classList.add('logo-error');

      console.warn(
        'Logo não encontrada. Confira assets/logo-taiba-buggy.webp.'
      );
    });
  });


  // WHATSAPP
  // Botões gerais e botões específicos dos roteiros.

  const makeWhatsAppUrl = message =>
    `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

  $$('[data-whatsapp="geral"]').forEach(link => {
    link.href = makeWhatsAppUrl(
      'Olá! Gostaria de conhecer os passeios da Taiba Buggy Adventure. Pode me enviar informações sobre horários, valores e disponibilidade?'
    );
  });

  $$('[data-tour]').forEach(link => {
    const tour =
      link.getAttribute('data-tour') || 'um passeio de buggy';

    link.href = makeWhatsAppUrl(
      `Olá! Gostaria de consultar informações sobre ${tour} na Taíba, incluindo valores, horários e disponibilidade.`
    );
  });


  // CABEÇALHO E MENU

  const header = $('#header');
  const menuToggle = $('#menuToggle');
  const navigation = $('#navigation');
  const scrollProgress = $('#scrollProgress');

  function updateScroll() {
    const scrollY = window.scrollY || 0;

    if (header) {
      header.classList.toggle('is-scrolled', scrollY > 35);
    }

    if (scrollProgress) {
      const total =
        document.documentElement.scrollHeight - window.innerHeight;

      scrollProgress.style.width =
        `${total > 0 ? (scrollY / total) * 100 : 0}%`;
    }
  }

  window.addEventListener('scroll', updateScroll, {
    passive: true
  });

  updateScroll();


  // MENU RESPONSIVO

  function closeMenu() {
    if (!menuToggle || !navigation) return;

    menuToggle.classList.remove('is-open');
    navigation.classList.remove('is-open');

    menuToggle.setAttribute('aria-expanded', 'false');
  }

  if (menuToggle && navigation) {

    menuToggle.addEventListener('click', () => {
      const open = navigation.classList.toggle('is-open');

      menuToggle.classList.toggle('is-open', open);

      menuToggle.setAttribute(
        'aria-expanded',
        String(open)
      );
    });

    $$('a', navigation).forEach(link => {
      link.addEventListener('click', closeMenu);
    });

    document.addEventListener('keydown', event => {
      if (event.key === 'Escape') closeMenu();
    });
  }


  // ANIMAÇÕES DE ENTRADA

  const revealTargets = $$(
    '.essence-heading, .essence-photo, .section-heading, .experience-card, .quote-content, .landscape-photo, .final-content'
  );

  if ('IntersectionObserver' in window) {

    const revealObserver = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {

          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');

            revealObserver.unobserve(entry.target);
          }

        });
      },
      { threshold: 0.12 }
    );

    revealTargets.forEach(element => {
      element.classList.add('reveal');
      revealObserver.observe(element);
    });

  } else {

    revealTargets.forEach(element => {
      element.classList.add('is-visible');
    });

  }


  // ANO AUTOMÁTICO NO RODAPÉ

  const year = $('#year');

  if (year) {
    year.textContent = new Date().getFullYear();
  }


  // GALERIA E AMPLIAÇÃO DAS FOTOGRAFIAS

  const photoDialog = $('#photoDialog');
  const lightboxImage = $('#lightboxImage');
  const lightboxCaption = $('#lightboxCaption');
  const closeLightbox = $('#closeLightbox');

  $$('[data-lightbox]').forEach(button => {

    button.addEventListener('click', () => {

      const imagePath = button.getAttribute('data-lightbox');

      if (!imagePath || !photoDialog || !lightboxImage) {
        return;
      }

      lightboxImage.src = imagePath;

      lightboxImage.alt =
        button.querySelector('img')?.alt || 'Fotografia da Taíba';

      if (lightboxCaption) {
        lightboxCaption.textContent =
          button.getAttribute('data-caption') || '';
      }

      if (typeof photoDialog.showModal === 'function') {
        photoDialog.showModal();
      } else {
        window.open(imagePath, '_blank', 'noopener');
      }

    });

  });

  if (closeLightbox && photoDialog) {
    closeLightbox.addEventListener('click', () => {
      photoDialog.close();
    });
  }

  if (photoDialog) {

    photoDialog.addEventListener('click', event => {

      if (event.target === photoDialog) {
        photoDialog.close();
      }

    });

  }


  // CENA 3D
  // O site continua funcionando mesmo que o GLB ou WebGL falhe.

  const canvas = $('#buggyCanvas');

  if (!canvas || !window.THREE) {

    console.warn(
      'Three.js não disponível; a página seguirá normalmente com a fotografia de fundo.'
    );

    return;
  }

  let renderer;
  let scene;
  let camera;
  let vehicleRig;
  let mixer;

  let frameId = 0;
  let resizeObserver;

  const clock = new THREE.Clock();

  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches;

  let pointerX = 0;
  let pointerY = 0;
  let scrollAmount = 0;


  try {

    // RENDERIZADOR

    renderer = new THREE.WebGLRenderer({
      canvas,
      alpha: true,
      antialias: true,
      powerPreference: 'high-performance'
    });

    renderer.setPixelRatio(
      Math.min(window.devicePixelRatio || 1, 1.6)
    );

    renderer.outputEncoding = THREE.sRGBEncoding;

    renderer.toneMapping = THREE.ACESFilmicToneMapping;

    renderer.toneMappingExposure = 1.12;

    renderer.setClearColor(0x000000, 0);


    // CENA

    scene = new THREE.Scene();

    camera = new THREE.PerspectiveCamera(
      36,
      1,
      0.1,
      100
    );

    camera.position.set(5.8, 3.5, 8.2);

    camera.lookAt(0, 1, 0);


    // GRUPO DO BUGGY

    vehicleRig = new THREE.Group();

    scene.add(vehicleRig);


    // ILUMINAÇÃO

    scene.add(
      new THREE.HemisphereLight(
        0xe9f4f6,
        0x51402d,
        2.05
      )
    );

    const keyLight = new THREE.DirectionalLight(
      0xffdfb2,
      3.1
    );

    keyLight.position.set(4, 7, 5);

    scene.add(keyLight);


    const fillLight = new THREE.DirectionalLight(
      0x9bd4e1,
      1.6
    );

    fillLight.position.set(-5, 3, -4);

    scene.add(fillLight);


    const rimLight = new THREE.DirectionalLight(
      0xffffff,
      1.9
    );

    rimLight.position.set(0, 5, -7);

    scene.add(rimLight);


    // SOMBRA DO BUGGY

    const shadow = new THREE.Mesh(
      new THREE.CircleGeometry(2.7, 64),

      new THREE.MeshBasicMaterial({
        color: 0x071e27,
        transparent: true,
        opacity: 0.2,
        depthWrite: false
      })
    );

    shadow.rotation.x = -Math.PI / 2;

    shadow.position.y = -0.025;

    shadow.scale.set(1.55, 0.72, 1);

    vehicleRig.add(shadow);


    // AJUSTE DA CÂMERA E DO CANVAS

    function resizeScene() {

      if (!renderer || !camera) return;

      const width = Math.max(
        1,
        canvas.clientWidth ||
        canvas.parentElement.clientWidth ||
        1
      );

      const height = Math.max(
        1,
        canvas.clientHeight ||
        canvas.parentElement.clientHeight ||
        1
      );

      renderer.setSize(width, height, false);

      camera.aspect = width / height;

      camera.fov = window.innerWidth <= 700 ? 42 : 36;

      camera.position.set(5.8, 3.5, 8.2);

      if (window.innerWidth <= 700) {
        camera.position.set(5.5, 3.8, 8.8);
      }

      camera.lookAt(0, 0.9, 0);

      camera.updateProjectionMatrix();
    }

    resizeScene();


    // REDIMENSIONAMENTO AUTOMÁTICO

    if (
      'ResizeObserver' in window &&
      canvas.parentElement
    ) {

      resizeObserver = new ResizeObserver(resizeScene);

      resizeObserver.observe(canvas.parentElement);

    } else {

      window.addEventListener(
        'resize',
        resizeScene,
        { passive: true }
      );

    }


    // CARREGAMENTO DO MODELO 3D REAL

    if (THREE.GLTFLoader) {

      const loader = new THREE.GLTFLoader();

      loader.load(

        './assets/dune_buggy.glb',

        gltf => {

          const model = gltf.scene;

          // CONFIGURAÇÃO DAS MALHAS E MATERIAIS

          model.traverse(object => {

            if (!object.isMesh) return;

            object.castShadow = true;

            object.receiveShadow = true;

            const mats = Array.isArray(object.material)
              ? object.material
              : [object.material];

            mats.filter(Boolean).forEach(material => {

              if (material.map) {
                material.map.encoding = THREE.sRGBEncoding;
              }

            });

          });


          // DIMENSÕES DO MODELO

          const bounds = new THREE.Box3().setFromObject(model);

          const size = new THREE.Vector3();

          const center = new THREE.Vector3();

          bounds.getSize(size);

          bounds.getCenter(center);


          // NORMALIZAÇÃO DO TAMANHO

          const longestSide = Math.max(
            size.x,
            size.y,
            size.z
          ) || 1;

          const scale = 4.9 / longestSide;

          model.scale.setScalar(scale);


          // CENTRALIZAÇÃO

          model.position.set(
            -center.x * scale,
            -bounds.min.y * scale,
            -center.z * scale
          );

          vehicleRig.add(model);


          // ANIMAÇÕES ORIGINAIS DO MODELO, SE EXISTIREM

          if (
            gltf.animations &&
            gltf.animations.length
          ) {

            mixer = new THREE.AnimationMixer(model);

            gltf.animations.forEach(clip => {
              mixer.clipAction(clip).play();
            });

          }

          console.info('Modelo dune_buggy.glb carregado.');

        },

        undefined,

        error => {

          console.warn(
            'Modelo 3D não encontrado. Confira se dune_buggy.glb está dentro de assets.',
            error
          );

        }

      );

    } else {

      console.warn(
        'GLTFLoader ausente. O site continuará com a imagem de fundo.'
      );

    }


    // ANIMAÇÃO CONTÍNUA

    function animate() {

      frameId = requestAnimationFrame(animate);

      const delta = Math.min(
        clock.getDelta(),
        0.05
      );

      const elapsed = clock.elapsedTime;

      if (mixer) {
        mixer.update(delta);
      }

      if (vehicleRig && !reducedMotion) {

        // Movimento suave da suspensão.

        vehicleRig.position.y =
          Math.sin(elapsed * 1.25) * 0.035 -
          scrollAmount * 0.07;

        // Inclinação leve de acordo com o mouse.

        vehicleRig.rotation.y =
          pointerX * 0.1 +
          Math.sin(elapsed * 0.32) * 0.025;

        vehicleRig.rotation.x =
          pointerY * 0.035;

        vehicleRig.rotation.z =
          -pointerX * 0.018;

      }

      renderer.render(scene, camera);

    }


    // INTERAÇÃO COM MOUSE E ROLAGEM

    if (!reducedMotion) {

      window.addEventListener(
        'pointermove',
        event => {

          if (event.pointerType === 'touch') return;

          pointerX =
            (event.clientX / window.innerWidth - 0.5) * 2;

          pointerY =
            (event.clientY / window.innerHeight - 0.5) * 2;

        },
        { passive: true }
      );


      window.addEventListener(
        'scroll',
        () => {

          scrollAmount = Math.min(
            1,
            window.scrollY / Math.max(1, window.innerHeight)
          );

        },
        { passive: true }
      );

    }


    animate();


    // LIMPEZA DOS RECURSOS AO SAIR DA PÁGINA

    window.addEventListener(
      'pagehide',
      () => {

        if (frameId) {
          cancelAnimationFrame(frameId);
        }

        if (resizeObserver) {
          resizeObserver.disconnect();
        }

        if (renderer) {
          renderer.dispose();
        }

      },
      { once: true }
    );


  } catch (error) {

    console.error(
      'Não foi possível iniciar a animação 3D; o restante do site continua disponível.',
      error
    );

    if (renderer) {
      renderer.dispose();
    }

  }

})();
