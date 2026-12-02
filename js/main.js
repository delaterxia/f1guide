(() => {
  const quizSection = document.getElementById("q1-tires");

  if (!quizSection) {
    return;
  }

  const source = document.getElementById("tire-source");
  const resetButton = document.getElementById("reset-tires-btn");
  const cards = Array.from(quizSection.querySelectorAll(".dnd-tire-card[data-tire]"));
  const dropZones = Array.from(quizSection.querySelectorAll(".tire-dropzone[data-target]"));
  const checkButton = document.getElementById("check-quiz-btn");
  const result = document.getElementById("quiz-result");
  const scoreText = document.getElementById("quiz-score-text");
  const progressBar = document.getElementById("quiz-progressbar");
  const progressFill = document.getElementById("quiz-progress-bar");
  const tireOrder = ["soft", "medium", "hard", "intermediate", "wet"];
  let selectedCard = null;
  let dragState = null;
  let activeDropZone = null;

  const clearSelectedCard = () => {
    if (!selectedCard) {
      return;
    }

    selectedCard.classList.remove("is-selected");
    selectedCard.setAttribute("aria-pressed", "false");
    selectedCard = null;
  };

  const selectCard = (card) => {
    clearSelectedCard();
    selectedCard = card;
    selectedCard.classList.add("is-selected");
    selectedCard.setAttribute("aria-pressed", "true");
  };

  const clearActiveDropZone = () => {
    if (activeDropZone) {
      activeDropZone.classList.remove("is-drop-target");
      activeDropZone = null;
    }
  };

  const getDropZoneAt = (x, y) => dropZones.find((zone) => {
    const bounds = zone.getBoundingClientRect();
    return x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom;
  }) || null;

  const isPointInside = (element, x, y) => {
    const bounds = element.getBoundingClientRect();
    return x >= bounds.left && x <= bounds.right && y >= bounds.top && y <= bounds.bottom;
  };

  const placeCardInZone = (card, zone) => {
    const slot = zone.querySelector(".drop-slot");

    if (!slot) {
      return;
    }

    const existingCard = slot.querySelector(".dnd-tire-card");

    if (existingCard && existingCard !== card && source) {
      source.appendChild(existingCard);
    }

    slot.appendChild(card);
    clearSelectedCard();
  };

  const onMouseDown = (event) => {
    if (event.button !== 0) {
      return;
    }

    const card = event.target.closest(".dnd-tire-card[data-tire]");
    const slot = card ? card.closest(".drop-slot") : null;

    if (!card || (!source.contains(card) && !slot)) {
      return;
    }

    event.preventDefault();

    const rect = card.getBoundingClientRect();
    const clone = card.cloneNode(true);
    clone.classList.add("dnd-drag-clone");
    clone.setAttribute("aria-hidden", "true");
    clone.style.position = "fixed";
    clone.style.pointerEvents = "none";
    clone.style.zIndex = "1000";
    clone.style.width = "8.5rem";
    clone.style.height = rect.height + "px";
    clone.style.left = rect.left + "px";
    clone.style.top = rect.top + "px";
    clone.style.margin = "0";
    clone.style.boxSizing = "border-box";
    document.body.appendChild(clone);

    card.style.visibility = "hidden";
    dragState = {
      card,
      clone,
      offsetX: event.clientX - rect.left,
      offsetY: event.clientY - rect.top
    };
  };

  const onMouseMove = (event) => {
    if (!dragState) {
      return;
    }

    dragState.clone.style.left = `${event.clientX - dragState.offsetX}px`;
    dragState.clone.style.top = `${event.clientY - dragState.offsetY}px`;

    const nextDropZone = getDropZoneAt(event.clientX, event.clientY);

    if (nextDropZone !== activeDropZone) {
      clearActiveDropZone();
      activeDropZone = nextDropZone;

      if (activeDropZone) {
        activeDropZone.classList.add("is-drop-target");
      }
    }
  };

  const onMouseUp = (event) => {
    if (!dragState) {
      return;
    }

    const draggedCard = dragState.card;
    dragState.clone.remove();
    draggedCard.style.visibility = "";
    dragState = null;

    const dropZone = getDropZoneAt(event.clientX, event.clientY);
    clearActiveDropZone();

    if (dropZone) {
      placeCardInZone(draggedCard, dropZone);
    } else if (source && isPointInside(source, event.clientX, event.clientY)) {
      source.appendChild(draggedCard);
      clearSelectedCard();
    }
  };

  if (source && cards.length > 0) {
    cards.forEach((card) => {
      card.setAttribute("aria-pressed", "false");
    });

    quizSection.addEventListener("mousedown", onMouseDown);
    document.addEventListener("mousemove", onMouseMove);
    document.addEventListener("mouseup", onMouseUp);
    quizSection.addEventListener("dragstart", (event) => {
      if (event.target.closest(".dnd-tire-card img")) {
        event.preventDefault();
      }
    });

    quizSection.addEventListener("keydown", (event) => {
      const card = event.target.closest(".dnd-tire-card[data-tire]");
      const zone = event.target.closest(".tire-dropzone[data-target]");
      const isActivationKey = event.key === "Enter" || event.key === " " || event.key === "Spacebar";

      if (!isActivationKey) {
        return;
      }

      if (card) {
        event.preventDefault();
        selectCard(card);
      } else if (zone && selectedCard) {
        event.preventDefault();
        placeCardInZone(selectedCard, zone);
      }
    });
  }

  if (resetButton && source) {
    resetButton.addEventListener("click", () => {
      clearActiveDropZone();
      clearSelectedCard();
      tireOrder.forEach((tire) => {
        const card = quizSection.querySelector(`.dnd-tire-card[data-tire="${tire}"]`);

        if (card) {
          card.style.visibility = "";
          source.appendChild(card);
        }
      });
    });
  }

  if (checkButton && result && scoreText && progressBar && progressFill) {
    checkButton.addEventListener("click", () => {
      const tireQuestionCorrect = tireOrder.every((tire) => {
        const zone = dropZones.find((candidate) => candidate.dataset.target === tire);
        const card = zone ? zone.querySelector(".drop-slot .dnd-tire-card") : null;
        return Boolean(card && card.dataset.tire === tire);
      });

      const astonList = document.getElementById("aston-list");
      let astonQuestionCorrect = false;

      if (astonList) {
        const checkedPilots = Array.from(astonList.querySelectorAll('input[name="aston_pilots"]:checked'))
          .map((input) => input.value)
          .sort();
        astonQuestionCorrect = checkedPilots.length === 2
          && checkedPilots[0] === "alonso"
          && checkedPilots[1] === "stroll";
      }

      const winnerInput = document.getElementById("winner-input");
      const normalizedWinner = winnerInput ? winnerInput.value.trim().toLocaleLowerCase() : "";
      const winnerQuestionCorrect = normalizedWinner === "antonelli" || normalizedWinner === "антонелли";

      const finaleSelect = document.getElementById("finale-select");
      const finaleQuestionCorrect = Boolean(finaleSelect && finaleSelect.value === "abudhabi");

      const expectedTeams = {
        colapinto: "alpine",
        verstappen: "redbull",
        leclerc: "ferrari",
        piastri: "mclaren"
      };
      const q5Section = document.getElementById("q5-teams");
      const matchSelects = q5Section
        ? Array.from(q5Section.querySelectorAll(".match-select[data-pilot]"))
        : [];
      const teamsQuestionCorrect = matchSelects.length === Object.keys(expectedTeams).length
        && Object.keys(expectedTeams).every((pilot) => {
          const select = matchSelects.find((candidate) => candidate.dataset.pilot === pilot);
          return Boolean(select && select.value === expectedTeams[pilot]);
        });

      const correctAnswers = [
        tireQuestionCorrect,
        astonQuestionCorrect,
        winnerQuestionCorrect,
        finaleQuestionCorrect,
        teamsQuestionCorrect
      ].filter(Boolean).length;
      const percent = correctAnswers * 20;

      result.hidden = false;
      scoreText.textContent = `Правильно выполнено: ${percent}%`;
      progressBar.setAttribute("aria-valuenow", String(percent));
      progressFill.style.width = `${percent}%`;
      progressFill.style.backgroundColor = percent >= 80
        ? "#176b35"
        : percent >= 40
          ? "#8a5a00"
          : "#b71c1c";
    });
  }
})();

(() => {
  const searchInput = document.getElementById("site-search");
  const searchResults = document.getElementById("search-results");
  const searchForm = searchInput ? searchInput.closest("form") : null;

  if (!searchInput || !searchResults || !searchForm) {
    return;
  }

  const searchIndex = [
    {
      href: "index.html",
      title: "Главная — Формула-1",
      description: "Новости чемпионата, факты о Формуле-1 и обзор гоночных уик-эндов.",
      keywords: "F1 скорость гонки новости факты квалификация болид чемпионат"
    },
    {
      href: "rules.html",
      title: "Правила и шины",
      description: "Как проходят практики, квалификация и гонка; правила гоночного уик-энда.",
      keywords: "правила уик-энд практика квалификация гонка Pirelli шины состав soft medium hard intermediate wet"
    },
    {
      href: "rules.html#points",
      title: "Очки за места в гонке",
      description: "Система начисления очков пилотам в основной гонке Гран-при.",
      keywords: "очки points очков места победа чемпионат 25 18 15"
    },
    {
      href: "rules.html#tires",
      title: "Типы шин Pirelli",
      description: "Составы Soft, Medium, Hard, Intermediate и Wet и цвета их маркировки.",
      keywords: "rules.html#tires шины Pirelli мягкие жесткие слики красная желтая белая зеленая синяя"
    },
    {
      href: "teams.html",
      title: "Команды и пилоты",
      description: "Составы 11 команд и 22 пилота сезона 2026 года.",
      keywords: "команды пилоты McLaren Ferrari Феррари Макларен Red Bull Mercedes Aston Martin Alpine Haas Audi Cadillac Williams"
    },
    {
      href: "drivers.html",
      title: "Чемпионат пилотов",
      description: "Таблица личного зачёта, очки и победы пилотов сезона 2026.",
      keywords: "пилоты пилот чемпионат Ферстаппен Антонелли Хэмилтон Леклер Норрис Пиастри Расселл очки победы"
    },
    {
      href: "constructors.html",
      title: "Кубок конструкторов",
      description: "Положение команд в Кубке конструкторов и число подиумов.",
      keywords: "команды конструкторы Кубок очки подиумы Mercedes Ferrari Red Bull McLaren"
    },
    {
      href: "schedule.html",
      title: "Расписание Гран-при",
      description: "Календарь этапов Формулы-1 и ключевые гоночные трассы.",
      keywords: "расписание календарь Гран-при трассы автодром этапы даты Австралия Китай Япония Лас-Вегас Катар Абу-Даби"
    },
    {
      href: "quiz.html",
      title: "Тест о Формуле-1",
      description: "Проверьте знания о шинах, пилотах, победителях и командах.",
      keywords: "тест квиз quiz Pirelli шины пилоты Ферстаппен Абу-Даби команды соотнесите"
    }
  ];

  const normalize = (value) => value
    .toLocaleLowerCase("ru-RU")
    .replace(/ё/g, "е")
    .trim();

  const createResult = (entry) => {
    const item = document.createElement("li");
    const link = document.createElement("a");
    const title = document.createElement("strong");
    const description = document.createElement("span");

    link.href = entry.href;
    title.textContent = entry.title;
    description.textContent = entry.description;
    link.append(title, description);
    item.append(link);
    return item;
  };

  const renderResults = (query) => {
    const normalizedQuery = normalize(query);
    searchResults.replaceChildren();

    if (!normalizedQuery) {
      searchResults.hidden = true;
      return;
    }

    const terms = normalizedQuery.split(/\s+/);
    const matches = searchIndex
      .map((entry, order) => {
        const title = normalize(entry.title);
        const description = normalize(entry.description);
        const keywords = normalize(entry.keywords);
        const content = `${title} ${description} ${keywords}`;
        const matchedTerms = terms.filter((term) => content.includes(term));

        if (matchedTerms.length === 0) {
          return null;
        }

        const score = matchedTerms.length * 10
          + terms.filter((term) => title.includes(term)).length * 5
          + terms.filter((term) => keywords.includes(term)).length * 2;

        return { entry, order, score };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score || a.order - b.order);

    if (matches.length === 0) {
      searchResults.textContent = "По вашему запросу ничего не найдено";
      searchResults.hidden = false;
      return;
    }

    const list = document.createElement("ul");
    matches.forEach(({ entry }) => list.append(createResult(entry)));
    searchResults.append(list);
    searchResults.hidden = false;
  };

  searchResults.hidden = true;
  searchInput.addEventListener("input", () => renderResults(searchInput.value));
  searchForm.addEventListener("submit", (event) => {
    event.preventDefault();
    renderResults(searchInput.value);
  });

  document.addEventListener("click", (event) => {
    if (!searchForm.contains(event.target)) {
      searchResults.hidden = true;
    }
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !searchResults.hidden) {
      searchResults.hidden = true;
    }
  });
})();

(() => {
  const footer = document.querySelector("footer");
  const feedbackForm = footer ? footer.querySelector("form") : null;
  const confirmation = document.getElementById("feedback-confirmation");

  if (!footer || !feedbackForm) {
    return;
  }

  const fields = Array.from(feedbackForm.querySelectorAll("input, textarea"));

  if (fields.length === 0) {
    return;
  }

  feedbackForm.noValidate = true;

  const isValid = (field) => {
    const value = field.value.trim();

    if (!value) {
      return false;
    }

    if (field.type === "email") {
      return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(value);
    }

    return true;
  };

  const validateField = (field) => {
    const valid = isValid(field);
    field.classList.toggle("input-error", !valid);
    field.classList.toggle("input-valid", valid);
    field.setAttribute("aria-invalid", String(!valid));
    return valid;
  };

  const clearFieldState = (field) => {
    field.classList.remove("input-error", "input-valid");
    field.removeAttribute("aria-invalid");
  };

  feedbackForm.addEventListener("focusin", (event) => {
    if (!fields.includes(event.target)) {
      return;
    }

    clearFieldState(event.target);

    if (confirmation) {
      confirmation.hidden = true;
    }
  });

  feedbackForm.addEventListener("focusout", (event) => {
    if (fields.includes(event.target)) {
      validateField(event.target);
    }
  });

  feedbackForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const invalidFields = fields.filter((field) => !validateField(field));

    if (invalidFields.length > 0) {
      invalidFields[0].focus();
      return;
    }

    const nameField = feedbackForm.querySelector('[name="name"]');
    const emailField = feedbackForm.querySelector('[name="email"]');
    const messageField = feedbackForm.querySelector('[name="message"]');
    const developerSection = footer.querySelector("section");
    const emailMatch = developerSection
      ? developerSection.textContent.match(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/i)
      : null;
    const developerEmail = emailMatch && !emailMatch[0].toLowerCase().endsWith("@example.com")
      ? emailMatch[0]
      : null;
    let mailtoUrl = null;

    if (developerEmail && nameField && emailField && messageField) {
      const subject = "Обращение с сайта «Мир Формулы-1»";
      const body = [
        `Имя: ${nameField.value.trim()}`,
        `Email: ${emailField.value.trim()}`,
        "",
        messageField.value.trim()
      ].join("\n");
      mailtoUrl = `mailto:${developerEmail}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
    }

    if (confirmation) {
      confirmation.textContent = developerEmail
        ? "Ваше обращение подготовлено в почтовом приложении."
        : "Проверьте контакты владельца: адрес электронной почты не указан.";
      confirmation.hidden = false;
    }

    feedbackForm.reset();
    fields.forEach(clearFieldState);

    if (mailtoUrl) {
      window.location.href = mailtoUrl;
    }
  });
})();