/* eslint-disable no-undef */
$(function () {
  const grid = $("#grid");
  const gridMessage = $("#gridMessage");
  const selectedImage = $("#selectedImage");
  const selectedName = $("#selectedName");
  const placeholderSelected = $("#placeholderSelected");
  const voicePlayer = $("#voicePlayer")[0];

  let currentAudioSrc = null;

  // Util: cria card do personagem
  function createCharacterCard(char) {
    const card = $(`
      <button class="char-card" type="button" aria-pressed="false" aria-label="Selecionar ${escapeHtml(char.name)}">
        <img class="char-thumb" loading="lazy" alt="${escapeHtml(char.name)}" />
        <div class="char-name text-light text-center">${escapeHtml(char.name)}</div>
      </button>
    `);

    const img = card.find("img")[0];
    // fallback para imagens que falham
    img.src = char.selectIcon || "";
    img.onerror = () => { img.src = makePlaceholderDataURL(); };

    // clique/teclado
    card.on("click keydown", (ev) => {
      if (ev.type === "click" || (ev.type === "keydown" && (ev.key === "Enter" || ev.key === " "))) {
        selectCharacter(char, card);
        ev.preventDefault();
      }
    });

    return card;
  }

  // Seleciona personagem: atualiza painel esquerdo + toca áudio
  function selectCharacter(char, cardEl) {
    // visual estado ativo
    $(".char-card.active").removeClass("active").attr("aria-pressed", "false");
    cardEl.addClass("active").attr("aria-pressed", "true");

    // imagem grande
    selectedName.text(char.name || "");
    if (char.selectedImg) {
      selectedImage.attr("src", char.selectedImg);
      selectedImage.removeClass("d-none");
      placeholderSelected.addClass("d-none");
      // fallback pra grande
      selectedImage.off("error").on("error", () => {
        selectedImage.addClass("d-none");
        placeholderSelected.removeClass("d-none");
      });
    } else {
      selectedImage.addClass("d-none");
      placeholderSelected.removeClass("d-none");
    }

    // áudio
    if (currentAudioSrc && !voicePlayer.paused) {
      voicePlayer.pause();
      voicePlayer.currentTime = 0;
    }
    currentAudioSrc = char.audio || null;
    if (currentAudioSrc) {
      voicePlayer.src = currentAudioSrc;
      // tentar tocar (pode ser bloqueado por políticas do navegador)
      const playPromise = voicePlayer.play();
      if (playPromise && typeof playPromise.catch === "function") {
        playPromise.catch(() => {
          // mostra uma breve mensagem não intrusiva se falhar
          toast("Clique novamente para tocar o áudio (bloqueado pelo navegador).");
        });
      }
    }
  }

  // Carregar JSON
  $.getJSON("personagens.json")
    .done((data) => {
      const list = normalizeCharacters(data);
      if (!list.length) {
        gridMessage.text("Nenhum personagem encontrado em personagens.json.").removeClass("d-none");
        return;
      }

      // colocar skeletons durante carga de imagens
      grid.empty();
      list.forEach((char) => {
        const card = createCharacterCard(char);
        grid.append(card);
      });
    })
    .fail((xhr, status) => {
      gridMessage
        .html(`Erro ao carregar <code>personagens.json</code>: <strong>${escapeHtml(status)}</strong>.`)
        .removeClass("d-none");
    });

  // Helpers ------------------------------

  function normalizeCharacters(data) {
    // Aceita array direto ou objeto com .characters
    if (Array.isArray(data)) return sanitizeArray(data);
    if (data && Array.isArray(data.characters)) return sanitizeArray(data.characters);
    return [];
  }

  function sanitizeArray(arr) {
    return arr
      .filter(Boolean)
      .map((c) => ({
        id: Number(c.id ?? 0),
        name: String(c.name ?? "Desconhecido"),
        selectIcon: c.selectIcon ?? "",
        selectedImg: c.selectedImg ?? "",
        audio: c.audio ?? ""
      }));
  }

  function toast(msg) {
    // toast simples sem depender do componente do Bootstrap
    const el = $(`<div class="position-fixed bottom-0 start-50 translate-middle-x mb-3 px-3 py-2 rounded-3 text-bg-dark border border-secondary" style="z-index:1055">${escapeHtml(msg)}</div>`);
    $("body").append(el);
    setTimeout(() => el.fadeOut(300, () => el.remove()), 1800);
  }

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({ "&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;" }[m]));
  }

  // Gera um placeholder simples (data URL) para thumbs quebradas
  function makePlaceholderDataURL() {
    const svg = `<svg xmlns='http://www.w3.org/2000/svg' width='300' height='300'>
      <rect width='100%' height='100%' fill='#0f1117'/>
      <rect x='1' y='1' width='298' height='298' fill='none' stroke='#2b2f3a' stroke-width='2'/>
      <text x='50%' y='50%' dominant-baseline='middle' text-anchor='middle' font-family='sans-serif' font-size='18' fill='#6c757d'>sem imagem</text>
    </svg>`;
    return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  }
});
