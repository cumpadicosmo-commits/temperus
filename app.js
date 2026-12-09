(() => {
  const S = window.SITE || {};
  const reduzir = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const celular = matchMedia("(max-width: 760px)").matches;


  /* ── Rolagem que toca o vídeo ─────────────────────────────────────────── */
  const cine = document.querySelector(".cine");
  const canvas = cine && cine.querySelector(".cine-canvas");
  if (cine && canvas && S.frames && S.frames.total) {
    const ctx = canvas.getContext("2d");
    const total = S.frames.total;
    const padrao = celular ? S.frames.mobile : S.frames.desktop;
    const src = (i) => padrao.replace("{n}", String(i + 1).padStart(4, "0"));
    const quadros = new Array(total);
    const momentos = [...cine.querySelectorAll(".momento")];
    let alvo = 0, atual = 0, desenhado = -1;

    const carregar = (i) => {
      if (quadros[i]) return quadros[i];
      const img = new Image();
      img.decoding = "async";
      img.src = src(i);
      img.onload = () => { if (Math.round(atual) === i || desenhado === -1) desenhar(i, true); };
      return (quadros[i] = img);
    };

    // O primeiro quadro vem já (está pré-carregado no HTML). O resto só começa quando a página
    // terminou de carregar, para não disputar banda com o que aparece primeiro.
    carregar(0);
    if (!reduzir) {
      // Passadas (1 a cada 8, depois 1 a cada 4…) para cobrir o filme inteiro cedo
      const fila = [];
      for (const passo of [8, 4, 2, 1]) for (let i = 0; i < total; i += passo) if (!fila.includes(i)) fila.push(i);
      let k = 0;
      const lote = () => { for (let n = 0; n < 6 && k < fila.length; n++) carregar(fila[k++]); if (k < fila.length) setTimeout(lote, 40); };
      const iniciar = () => (window.requestIdleCallback ? requestIdleCallback(lote, { timeout: 2500 }) : setTimeout(lote, 800));
      if (document.readyState === "complete") iniciar();
      else addEventListener("load", iniciar, { once: true });
    }

    const pronto = (i) => quadros[i] && quadros[i].complete && quadros[i].naturalWidth;
    const maisProximo = (i) => {
      for (let d = 0; d < total; d++) {
        if (pronto(i - d)) return i - d;
        if (pronto(i + d)) return i + d;
      }
      return -1;
    };

    const ajustar = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(canvas.clientWidth * dpr);
      canvas.height = Math.round(canvas.clientHeight * dpr);
      desenhado = -1;
      desenhar(Math.round(atual), true);
    };

    function desenhar(i, forcar) {
      const j = maisProximo(i);
      if (j < 0 || (j === desenhado && !forcar)) return;
      const img = quadros[j];
      const cw = canvas.width, ch = canvas.height;
      const escala = Math.max(cw / img.naturalWidth, ch / img.naturalHeight); // "cover"
      const w = img.naturalWidth * escala, h = img.naturalHeight * escala;
      ctx.drawImage(img, (cw - w) / 2, (ch - h) * (cw > ch ? 0.8 : 0.5), w, h); // em tela deitada, preserva a base (o prato)
      desenhado = j;
    }

    const progresso = () => {
      const r = cine.getBoundingClientRect();
      const curso = cine.offsetHeight - innerHeight;
      return Math.min(1, Math.max(0, -r.top / (curso || 1)));
    };

    const atualizarMomentos = (p) => {
      for (const m of momentos) {
        const de = parseFloat(m.dataset.de || 0), ate = parseFloat(m.dataset.ate || 1);
        m.classList.toggle("ativo", p >= de && (p < ate || (ate >= 1 && p >= 1)));
      }
      cine.classList.toggle("andou", p > 0.02);
    };

    const quadro = () => {
      alvo = progresso() * (total - 1);
      atual += (alvo - atual) * 0.18; // suaviza: sensação de filme, não de slide
      if (Math.abs(alvo - atual) < 0.05) atual = alvo;
      desenhar(Math.round(atual));
      atualizarMomentos(atual / (total - 1));
      requestAnimationFrame(quadro);
    };

    addEventListener("resize", ajustar);
    requestAnimationFrame(ajustar); // depois do primeiro layout, sem forçar reflow na partida
    if (reduzir) atualizarMomentos(0);
    else requestAnimationFrame(quadro);
  }

  /* ── Parallax leve nas artes ──────────────────────────────────────────── */
  const artes = reduzir ? [] : [...document.querySelectorAll(".arte")];
  if (artes.length) {
    const mover = () => {
      for (const a of artes) {
        const r = a.parentElement.getBoundingClientRect();
        if (r.bottom < 0 || r.top > innerHeight) continue;
        const c = (r.top + r.height / 2 - innerHeight / 2) / innerHeight;
        a.style.transform = `translate3d(0, ${(c * -60).toFixed(1)}px, 0) scale(1.08)`;
      }
    };
    addEventListener("scroll", () => requestAnimationFrame(mover), { passive: true });
    mover();
  }

  /* ── Menu do celular: tela cheia ──────────────────────────────────────── */
  const mc = document.getElementById("menu-celular");
  const abrirMc = document.querySelector(".topo .menu-botao");
  if (mc && abrirMc) {
    const mudar = (abrir) => {
      mc.classList.toggle("aberto", abrir);
      mc.setAttribute("aria-hidden", String(!abrir));
      abrirMc.setAttribute("aria-expanded", String(abrir));
      document.documentElement.classList.toggle("menu-aberto", abrir);
      if (abrir) mc.querySelector(".menu-botao--fechar").focus(); else abrirMc.focus({ preventScroll: true });
    };
    abrirMc.addEventListener("click", () => mudar(true));
    mc.querySelector(".menu-botao--fechar").addEventListener("click", () => mudar(false));
    mc.querySelectorAll("[data-fechar]").forEach((l) => l.addEventListener("click", () => mudar(false)));
    addEventListener("keydown", (e) => { if (e.key === "Escape" && mc.classList.contains("aberto")) mudar(false); });
    matchMedia("(min-width: 941px)").addEventListener("change", (e) => { if (e.matches && mc.classList.contains("aberto")) mudar(false); });
  }

  /* ── Menu: destaca a seção que está na tela ───────────────────────────── */
  const linksMenu = [...document.querySelectorAll(".menu a[data-sec]")];
  if (linksMenu.length) {
    const secoes = linksMenu.map((l) => document.getElementById(l.dataset.sec)).filter(Boolean);
    const marcar = () => {
      const ref = innerHeight * 0.4;
      let atual = secoes[0];
      for (const sec of secoes) if (sec.getBoundingClientRect().top <= ref) atual = sec;
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 4) atual = secoes[secoes.length - 1];
      linksMenu.forEach((l) => l.classList.toggle("atual", l.dataset.sec === atual.id));
    };
    addEventListener("scroll", () => requestAnimationFrame(marcar), { passive: true });
    marcar();
  }

  /* ── Topo, revelar e ano ──────────────────────────────────────────────── */
  const topo = document.querySelector(".topo");
  const whats = document.querySelector(".whats");
  let formNaTela = false; // o botão flutuante se recolhe para não cobrir o "Enviar"
  const aoRolar = () => {
    topo && topo.classList.toggle("rolou", scrollY > 40);
    whats && whats.classList.toggle("visivel", scrollY > innerHeight * 0.6 && !formNaTela);
  };
  const formEl = document.querySelector(".form");
  const cobertos = new Set(); // no celular, o botão também não cobre a lista de drinks
  const vigia = new IntersectionObserver((es) => {
    es.forEach((e) => (e.isIntersecting ? cobertos.add(e.target) : cobertos.delete(e.target)));
    formNaTela = cobertos.size > 0; aoRolar();
  });
  if (formEl) vigia.observe(formEl);
  const listaDrinks = document.querySelector(".bar-lista ul");
  if (listaDrinks && celular) vigia.observe(listaDrinks);
  addEventListener("scroll", aoRolar, { passive: true });
  aoRolar();

  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.classList.add("visto"); io.unobserve(e.target); }
  }), { threshold: 0.18 });
  document.querySelectorAll(".revelar").forEach((el) => io.observe(el));
  document.querySelectorAll("[data-ano]").forEach((el) => (el.textContent = new Date().getFullYear()));

  /* ── Menu de drinks: mostra a taça do item apontado ───────────────────── */
  const drinks = document.querySelector(".bar");
  if (drinks) {
    const botoes = [...drinks.querySelectorAll("[data-drink]")];
    const tacas = [...drinks.querySelectorAll(".arte-drink")];
    const titulo = drinks.querySelector(".bar-legenda h3");
    const texto = drinks.querySelector(".bar-legenda p");
    const pedir = drinks.querySelector(".pedir");
    const palco = drinks.querySelector(".bar-palco");
    const trilho = drinks.querySelector(".bar-lista ul");
    const numero = String((S.whatsapp && S.whatsapp.numero) || "").replace(/\D/g, "");
    const pedido = (nome) => `https://wa.me/${numero}?text=${encodeURIComponent(`Olá! Vi no site da Temperus e quero o drink ${nome}.`)}`;
    // "mostrar" troca a taça (passando o mouse é só uma espiada); "escolher" fixa o drink do pedido
    let escolhido = 0;
    const mostrar = (i) => {
      tacas.forEach((t, n) => t.classList.toggle("ativo", n === i));
      titulo.textContent = botoes[i].dataset.nome;
      texto.textContent = botoes[i].dataset.desc;
      palco.style.setProperty("--cor", botoes[i].dataset.cor || "#d1231c");
      if (pedir && numero) pedir.href = pedido(botoes[i].dataset.nome);
    };
    const escolher = (i) => {
      escolhido = i;
      botoes.forEach((b, n) => b.setAttribute("aria-pressed", String(n === i)));
      mostrar(i);
      // no celular a lista é um trilho horizontal: centraliza o item escolhido
      if (trilho.scrollWidth > trilho.clientWidth) trilho.scrollTo({ left: botoes[i].offsetLeft - (trilho.clientWidth - botoes[i].offsetWidth) / 2, behavior: "smooth" });
    };
    escolher(0);
    botoes.forEach((b, i) => {
      b.addEventListener("pointerenter", (e) => { if (e.pointerType === "mouse") mostrar(i); });
      b.addEventListener("focus", () => mostrar(i));
      b.addEventListener("click", () => escolher(i));
    });
    const lista = drinks.querySelector(".bar-lista ul");
    lista.addEventListener("pointerleave", () => mostrar(escolhido));
    lista.addEventListener("focusout", (e) => { if (!lista.contains(e.relatedTarget)) mostrar(escolhido); });
  }

  /* ── Cardápio: cada opção abre e mostra seus pratos, e a foto acompanha ── */
  const abasBox = document.getElementById("abas-cardapio");
  if (abasBox) {
    const abas = [...abasBox.querySelectorAll(".aba")];
    const fotos = [...document.querySelectorAll("#cardapio .pilha img")];
    const selo = document.getElementById("cardapio-selo");
    const nomes = { almoco: "Buffet", jantar: "À la carte", pizzas: "Pizza de calabresa", beber: "Temperus Hot", casa: "Temperus" };
    const abrir = (aba, rolar) => {
      const id = aba.dataset.aba;
      abas.forEach((a) => {
        const on = a === aba;
        a.classList.toggle("aberta", on);
        a.querySelector(".aba-botao").setAttribute("aria-expanded", on ? "true" : "false");
      });
      fotos.forEach((f) => f.classList.toggle("on", f.dataset.aba === id));
      if (selo) {
        selo.classList.add("troca");
        setTimeout(() => { selo.textContent = nomes[id] || ""; selo.classList.remove("troca"); }, 220);
      }
      if (rolar && matchMedia("(max-width: 860px)").matches) {
        setTimeout(() => {
          const r = aba.getBoundingClientRect();
          if (r.top < 90 || r.bottom > innerHeight - 20) window.scrollBy({ top: r.top - 100, behavior: reduzir ? "auto" : "smooth" });
        }, 380);
      }
    };
    abas.forEach((aba) => {
      aba.querySelector(".aba-botao").addEventListener("click", () => {
        if (aba.classList.contains("aberta")) return;
        abrir(aba, true);
      });
    });
  }

  /* ── Reservas: com o vídeo local, play toca aqui e o vídeo leva à publicação ── */
  document.querySelectorAll(".post[data-codigo]").forEach((post) => {
    const codigo = post.dataset.codigo;
    const arquivo = S.publicacoes && S.publicacoes[codigo] && S.publicacoes[codigo].video;
    if (!arquivo) return;
    const tela = post.querySelector(".post-tela");
    const link = document.createElement("a");
    link.className = "post-link"; link.href = `https://www.instagram.com/reel/${codigo}/`;
    link.target = "_blank"; link.rel = "noopener"; link.setAttribute("aria-label", "Abrir a publicação no Instagram");
    const video = document.createElement("video");
    video.src = `${arquivo}#t=0.1`; video.preload = "metadata"; video.playsInline = true; video.loop = true;
    link.appendChild(video);
    const play = document.createElement("button");
    play.type = "button"; play.className = "post-play";
    const estado = () => {
      post.classList.toggle("tocando", !video.paused);
      play.setAttribute("aria-label", video.paused ? "Assistir o vídeo" : "Pausar o vídeo");
    };
    play.addEventListener("click", () => {
      if (!video.paused) return video.pause();
      document.querySelectorAll(".post video").forEach((v) => v !== video && v.pause());
      video.play();
    });
    video.addEventListener("play", estado); video.addEventListener("pause", estado);
    tela.replaceChildren(link, play);
    estado();
  });

  /* ── Avaliações 5 estrelas do Google ──────────────────────────────────── */
  const comentarios = document.querySelector(".comentarios");
  const cinco = (S.avaliacoes || []).filter((av) => av.texto && (av.estrelas || 5) === 5);
  if (comentarios && cinco.length) {
    for (const av of cinco) {
      const item = document.createElement("figure");
      const estrelas = document.createElement("span"); estrelas.className = "estrelas"; estrelas.textContent = "★★★★★"; estrelas.setAttribute("aria-label", "5 estrelas");
      const texto = document.createElement("blockquote"); texto.textContent = av.texto;
      const nome = document.createElement("figcaption"); nome.textContent = `${av.nome} · Google`;
      item.append(estrelas, texto, nome); comentarios.appendChild(item);
    }
    comentarios.hidden = false;
    document.querySelector(".elogios").hidden = true;
  }

  /* ── Botões de contato: WhatsApp se houver número, senão ligação ──────── */
  const zap = String((S.whatsapp && S.whatsapp.numero) || "").replace(/\D/g, "");
  if (zap) {
    const link = (msg) => `https://wa.me/${zap}?text=${encodeURIComponent(msg || "")}`;
    const abrir = (el, href) => { el.href = href; el.target = "_blank"; el.rel = "noopener"; };
    if (whats) {
      abrir(whats, link(S.whatsapp.mensagem));
      whats.classList.remove("whats--fone");
      whats.setAttribute("aria-label", "Conversar no WhatsApp");
    }
    document.querySelectorAll("[data-zap]").forEach((el) => abrir(el, link(S.whatsapp.mensagem)));
    document.querySelectorAll('[data-acao="reservar"]').forEach((el) => { abrir(el, link(S.whatsapp.mensagem)); el.textContent = "Reservar pelo WhatsApp"; });
    document.querySelectorAll('[data-acao="evento"]').forEach((el) => { abrir(el, link(S.whatsapp.mensagemEvento)); el.textContent = "Pedir orçamento"; });
  }

  /* ── Formulário → e-mail ──────────────────────────────────────────────── */
  const form = document.querySelector(".form");
  if (form && S.contato && S.contato.email) {
    form.hidden = false;
    const status = form.querySelector(".form-status");
    const botao = form.querySelector("button[type=submit]");
    const avisar = (txt, tipo) => { status.textContent = txt; status.className = `form-status campo--inteiro ${tipo || ""}`; };

    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      if (form.elements._honey.value) return; // robô
      let valido = true;
      form.querySelectorAll("[required]").forEach((c) => {
        const ok = c.type === "email" ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(c.value) : c.value.trim().length > 1;
        c.closest(".campo").classList.toggle("erro", !ok);
        if (!ok) valido = false;
      });
      if (!valido) return avisar("Confira os campos destacados.", "falha");

      const dados = Object.fromEntries(new FormData(form));
      delete dados._honey;
      const assunto = S.contato.assunto || `Novo contato pelo site ${S.nome || ""}`;
      let url, corpo;
      if (S.contato.web3formsChave) {
        url = "https://api.web3forms.com/submit";
        corpo = { access_key: S.contato.web3formsChave, subject: assunto, from_name: S.nome, ...dados };
      } else {
        url = `https://formsubmit.co/ajax/${encodeURIComponent(S.contato.email)}`;
        corpo = { _subject: assunto, _template: "table", _captcha: "false", ...dados };
      }

      botao.disabled = true;
      avisar("Enviando…");
      try {
        const r = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json", Accept: "application/json" },
          body: JSON.stringify(corpo),
        });
        const j = await r.json().catch(() => ({}));
        if (!r.ok || j.success === false || j.success === "false") throw new Error(j.message || r.status);
        form.reset();
        avisar("Recebemos seu contato. Em breve falamos com você.", "ok");
      } catch (e) {
        console.warn("Falha no envio do formulário:", e);
        avisar("Não foi possível enviar agora. Ligue para a gente.", "falha");
      } finally {
        botao.disabled = false;
      }
    });
  }
})();
