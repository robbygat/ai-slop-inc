(() => {
  "use strict";

  document.querySelectorAll("[data-year]").forEach((node) => {
    node.textContent = String(new Date().getFullYear());
  });

  const motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");

  // Silent 4-card 3D orbital rotating hero deck (NO fullscreen modal, NO audio playback)
  const deck = document.querySelector("[data-hero-deck]");
  const cards = deck ? [...deck.querySelectorAll("[data-deck-card]")] : [];
  const pips = [...document.querySelectorAll("[data-deck-pick]")];

  if (deck && cards.length) {
    let activeIndex = 0;
    let cycleTimer = 0;
    const total = cards.length;
    const CYCLE_MS = 4400;

    function renderSlots() {
      cards.forEach((card, cardIndex) => {
        // Compute clean modular orbital slot:
        // 0 = Center Spotlight, 1 = Right Wing, 2 = Rear Horizon, 3 = Left Wing
        const slot = (cardIndex - activeIndex + total) % total;
        card.dataset.slot = String(slot);
        card.setAttribute("aria-current", slot === 0 ? "true" : "false");
      });

      pips.forEach((pip) => {
        const idx = Number(pip.dataset.deckPick);
        pip.setAttribute("aria-selected", String(idx === activeIndex));
      });
    }

    function stepTo(index) {
      activeIndex = ((index % total) + total) % total;
      renderSlots();
      pulseOrbs();
    }

    function restartAutoRotate() {
      window.clearInterval(cycleTimer);
      if (motionPreference.matches) return;
      cycleTimer = window.setInterval(() => {
        if (document.hidden) return;
        stepTo(activeIndex + 1);
      }, CYCLE_MS);
    }

    cards.forEach((card, idx) => {
      const handleSelect = () => {
        // Clicking any side card rotates it straight to center; clicking the centered card glides to the next game.
        if (idx === activeIndex) {
          stepTo(activeIndex + 1);
        } else {
          stepTo(idx);
        }
        restartAutoRotate();
      };

      card.addEventListener("click", handleSelect);
      card.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          handleSelect();
        } else if (event.key === "ArrowRight") {
          event.preventDefault();
          stepTo(activeIndex + 1);
          restartAutoRotate();
        } else if (event.key === "ArrowLeft") {
          event.preventDefault();
          stepTo(activeIndex - 1);
          restartAutoRotate();
        }
      });
    });

    pips.forEach((pip) => {
      pip.addEventListener("click", () => {
        stepTo(Number(pip.dataset.deckPick));
        restartAutoRotate();
      });
    });

    // Mobile swipe support to smoothly rotate cards on phones
    let touchStartX = 0;
    let touchStartY = 0;
    deck.addEventListener(
      "touchstart",
      (event) => {
        const t = event.touches[0];
        if (!t) return;
        touchStartX = t.clientX;
        touchStartY = t.clientY;
      },
      { passive: true },
    );
    deck.addEventListener(
      "touchend",
      (event) => {
        const t = event.changedTouches[0];
        if (!t) return;
        const dx = t.clientX - touchStartX;
        const dy = t.clientY - touchStartY;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          stepTo(dx < 0 ? activeIndex + 1 : activeIndex - 1);
          restartAutoRotate();
        }
      },
      { passive: true },
    );

    // Smooth spring pointer parallax + 60fps orbital float for hero storefront medallions
    const stage = document.querySelector("[data-hero-stage]") || deck;
    const orbs = [...document.querySelectorAll(".hero-orb")];
    const orbConfigs = [
      { rx: 22, ry: 16, fx: 0.42, fy: 0.58, ph: 0.2, rotBase: -5, rotAmp: 6, depth: 1.5 },
      { rx: 24, ry: 15, fx: 0.37, fy: 0.52, ph: 1.7, rotBase: 5, rotAmp: 6, depth: 1.6 },
      { rx: 20, ry: 18, fx: 0.46, fy: 0.41, ph: 3.1, rotBase: 4, rotAmp: 5.5, depth: 1.75 },
      { rx: 26, ry: 12, fx: 0.34, fy: 0.62, ph: 4.5, rotBase: -1, rotAmp: 5, depth: 1.9 },
      { rx: 21, ry: 17, fx: 0.44, fy: 0.49, ph: 5.6, rotBase: -4, rotAmp: 5.5, depth: 1.65 },
    ];
    let targetPx = 0;
    let targetPy = 0;
    let curPx = 0;
    let curPy = 0;
    let orbBurst = 0;
    let orbTime = 0;
    let lastFrame = performance.now();

    function pulseOrbs() {
      orbBurst = 1;
    }

    if (window.matchMedia("(pointer: fine)").matches && !motionPreference.matches) {
      const hero = deck.closest(".hero");
      hero?.addEventListener(
        "pointermove",
        (event) => {
          const rect = hero.getBoundingClientRect();
          if (!rect.width || !rect.height) return;
          const nx = (event.clientX - rect.left) / rect.width - 0.5;
          const ny = (event.clientY - rect.top) / rect.height - 0.5;
          targetPx = nx * -20;
          targetPy = ny * -15;
        },
        { passive: true },
      );
      hero?.addEventListener("pointerleave", () => {
        targetPx = 0;
        targetPy = 0;
      });
    }

    if (orbs.length && !motionPreference.matches) {
      const mobileMq = window.matchMedia("(max-width: 720px)");
      const animateOrbs = (now) => {
        const dt = Math.min(0.05, (now - lastFrame) / 1000);
        lastFrame = now;

        if (!document.hidden) {
          orbTime += dt * (1 + orbBurst * 1.45);
          orbBurst *= Math.pow(0.08, dt);
          if (orbBurst < 0.002) orbBurst = 0;

          curPx += (targetPx - curPx) * Math.min(1, dt * 6.5);
          curPy += (targetPy - curPy) * Math.min(1, dt * 6.5);
          stage.style.setProperty("--px", `${curPx.toFixed(2)}px`);
          stage.style.setProperty("--py", `${curPy.toFixed(2)}px`);

          const isMobile = mobileMq.matches;
          orbs.forEach((orb, idx) => {
            const cfg = orbConfigs[idx % orbConfigs.length];
            const t = orbTime;
            if (isMobile) {
              // Gentle organic arc wave on phones so all 5 logos stay legible and tactile
              const arcY = (idx === 2 ? -6 : idx === 1 || idx === 3 ? -2 : 4);
              const x = Math.sin(t * 0.95 + idx * 1.15) * 4.5;
              const y = arcY + Math.cos(t * 1.2 + idx * 1.05) * (6.5 + orbBurst * 5);
              const r = Math.sin(t * 0.85 + idx * 1.4) * (4.5 + orbBurst * 4);
              orb.style.setProperty("--ox", `${x.toFixed(2)}px`);
              orb.style.setProperty("--oy", `${y.toFixed(2)}px`);
              orb.style.setProperty("--or", `${r.toFixed(2)}deg`);
            } else {
              // Wide, smooth figure-8 elliptical zero-G drift + foreground spring parallax
              const burstLift = Math.sin(orbBurst * Math.PI) * 10;
              const x =
                Math.sin(t * cfg.fx + cfg.ph) * cfg.rx +
                Math.cos(t * cfg.fy * 0.5 + cfg.ph) * 6 +
                curPx * cfg.depth;
              const y =
                Math.cos(t * cfg.fy + cfg.ph) * cfg.ry +
                Math.sin(t * cfg.fx * 0.6 + cfg.ph) * 5 +
                curPy * cfg.depth -
                burstLift;
              const r =
                cfg.rotBase +
                Math.sin(t * cfg.fx * 0.9 + cfg.ph) * cfg.rotAmp +
                curPx * 0.14;
              orb.style.setProperty("--ox", `${x.toFixed(2)}px`);
              orb.style.setProperty("--oy", `${y.toFixed(2)}px`);
              orb.style.setProperty("--or", `${r.toFixed(2)}deg`);
            }
          });
        }
        window.requestAnimationFrame(animateOrbs);
      };
      window.requestAnimationFrame(animateOrbs);
    }

    renderSlots();
    restartAutoRotate();
  }

  // Strictly silent, smooth playback across all hero video cards (pauses cleanly when tab hidden)
  const heroVideos = [...document.querySelectorAll(".hero-deck video")];
  function syncHeroVideos() {
    const ok = !document.hidden && !motionPreference.matches && !navigator.connection?.saveData;
    heroVideos.forEach((vid) => {
      vid.muted = true;
      if (ok) {
        vid.play().catch(() => {});
      } else {
        vid.pause();
      }
    });
  }
  document.addEventListener("visibilitychange", syncHeroVideos);
  motionPreference.addEventListener?.("change", syncHeroVideos);
  window.addEventListener("load", syncHeroVideos);
  syncHeroVideos();

  // Slop.game 16:9 Cinema Showcase Film controller (play/pause, sound toggle, live progress bar)
  const filmRoot = document.querySelector("[data-slop-film]");
  if (filmRoot) {
    const filmVideo = filmRoot.querySelector("[data-film-video]");
    const playBtn = filmRoot.querySelector("[data-film-play]");
    const soundBtn = filmRoot.querySelector("[data-film-sound]");
    const soundLabel = filmRoot.querySelector("[data-film-sound-label]");
    const progressFill = filmRoot.querySelector("[data-film-progress]");

    if (filmVideo) {
      let filmVisible = !("IntersectionObserver" in window);
      let userPaused = false;
      let progressRaf = 0;

      function updateFilmUI() {
        const paused = filmVideo.paused;
        filmRoot.classList.toggle("is-paused", paused);
        if (playBtn) {
          playBtn.setAttribute("aria-pressed", String(!paused));
          playBtn.setAttribute(
            "aria-label",
            paused ? "Play showcase film" : "Pause showcase film",
          );
        }

        const unmuted = !filmVideo.muted;
        filmRoot.classList.toggle("is-unmuted", unmuted);
        if (soundBtn) {
          soundBtn.setAttribute("aria-pressed", String(unmuted));
          soundBtn.setAttribute(
            "aria-label",
            unmuted ? "Mute showcase film" : "Unmute showcase film",
          );
        }
        if (soundLabel) {
          soundLabel.textContent = unmuted ? "Mute" : "Sound";
        }
      }

      function tickProgress() {
        progressRaf = 0;
        if (progressFill && filmVideo.duration > 0) {
          const ratio = Math.min(1, Math.max(0, filmVideo.currentTime / filmVideo.duration));
          progressFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
        }
        if (!filmVideo.paused && !document.hidden && filmVisible) {
          progressRaf = window.requestAnimationFrame(tickProgress);
        }
      }

      function syncFilmPlayback() {
        const shouldPlay =
          filmVisible &&
          !document.hidden &&
          !userPaused &&
          !motionPreference.matches &&
          !navigator.connection?.saveData;

        if (shouldPlay) {
          filmVideo
            .play()
            .then(() => {
              updateFilmUI();
              if (!progressRaf) progressRaf = window.requestAnimationFrame(tickProgress);
            })
            .catch(() => {
              updateFilmUI();
            });
        } else {
          filmVideo.pause();
          updateFilmUI();
        }
      }

      function toggleFilmPlay() {
        if (filmVideo.paused) {
          userPaused = false;
          filmVideo
            .play()
            .then(() => {
              updateFilmUI();
              if (!progressRaf) progressRaf = window.requestAnimationFrame(tickProgress);
            })
            .catch(() => {
              updateFilmUI();
            });
        } else {
          userPaused = true;
          filmVideo.pause();
          updateFilmUI();
        }
      }

      playBtn?.addEventListener("click", toggleFilmPlay);
      filmVideo.addEventListener("click", toggleFilmPlay);

      soundBtn?.addEventListener("click", () => {
        filmVideo.muted = !filmVideo.muted;
        if (!filmVideo.muted && filmVideo.paused) {
          userPaused = false;
          filmVideo.play().catch(() => {});
        }
        updateFilmUI();
        if (!filmVideo.paused && !progressRaf) {
          progressRaf = window.requestAnimationFrame(tickProgress);
        }
      });

      filmVideo.addEventListener("play", () => {
        updateFilmUI();
        if (!progressRaf) progressRaf = window.requestAnimationFrame(tickProgress);
      });
      filmVideo.addEventListener("pause", updateFilmUI);
      filmVideo.addEventListener("timeupdate", () => {
        if (progressFill && filmVideo.duration > 0) {
          const ratio = Math.min(1, Math.max(0, filmVideo.currentTime / filmVideo.duration));
          progressFill.style.transform = `scaleX(${ratio.toFixed(4)})`;
        }
      });

      if ("IntersectionObserver" in window) {
        new IntersectionObserver(
          ([entry]) => {
            filmVisible = entry.isIntersecting;
            syncFilmPlayback();
          },
          { threshold: 0.2 },
        ).observe(filmRoot);
      }

      document.addEventListener("visibilitychange", syncFilmPlayback);
      motionPreference.addEventListener?.("change", syncFilmPlayback);
      updateFilmUI();
      syncFilmPlayback();
    }
  }

  // Interactive 3D Titanium iPhone 17 Pro App Explorer (vertical swipe + chapter tabs + 3D parallax)
  const explorer = document.querySelector("[data-slop-explorer]");
  if (explorer) {
    const phoneStage = explorer.querySelector("[data-phone-stage]");
    const viewport = explorer.querySelector("[data-phone-viewport]");
    const track = explorer.querySelector("[data-phone-track]");
    const slides = track ? [...track.querySelectorAll(".iphone-slide")] : [];
    const chapters = [...explorer.querySelectorAll("[data-chapter]")];
    const prevBtn = explorer.querySelector("[data-phone-prev]");
    const nextBtn = explorer.querySelector("[data-phone-next]");
    const counter = explorer.querySelector("[data-phone-counter]");

    if (track && slides.length) {
      let activeSlide = 0;
      let explorerVisible = !("IntersectionObserver" in window);
      const totalSlides = slides.length;

      function syncSlideVideos() {
        const allowPlay =
          explorerVisible &&
          !document.hidden &&
          !motionPreference.matches &&
          !navigator.connection?.saveData;

        slides.forEach((slide, idx) => {
          const vid = slide.querySelector("[data-slide-video]");
          if (!vid) return;
          vid.muted = true;
          if (idx === activeSlide && allowPlay) {
            vid.play().catch(() => {});
          } else {
            vid.pause();
          }
        });
      }

      function goToSlide(index) {
        activeSlide = ((index % totalSlides) + totalSlides) % totalSlides;
        track.style.transform = `translate3d(0, ${-activeSlide * 100}%, 0)`;

        chapters.forEach((btn) => {
          const idx = Number(btn.dataset.chapter);
          btn.setAttribute("aria-selected", String(idx === activeSlide));
        });

        if (counter) {
          counter.textContent = `${String(activeSlide + 1).padStart(2, "0")} / ${String(totalSlides).padStart(2, "0")}`;
        }

        if (phoneStage) {
          phoneStage.style.setProperty("--shift", String(activeSlide - 2));
        }

        syncSlideVideos();
      }

      chapters.forEach((btn) => {
        btn.addEventListener("click", () => {
          goToSlide(Number(btn.dataset.chapter));
        });
        btn.addEventListener("keydown", (event) => {
          if (event.key === "ArrowDown" || event.key === "ArrowRight") {
            event.preventDefault();
            const next = (activeSlide + 1) % totalSlides;
            goToSlide(next);
            chapters[next]?.focus();
          } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
            event.preventDefault();
            const prev = (activeSlide - 1 + totalSlides) % totalSlides;
            goToSlide(prev);
            chapters[prev]?.focus();
          }
        });
      });

      prevBtn?.addEventListener("click", () => goToSlide(activeSlide - 1));
      nextBtn?.addEventListener("click", () => goToSlide(activeSlide + 1));

      if (viewport) {
        viewport.addEventListener("keydown", (event) => {
          if (event.key === "ArrowDown" || event.key === "PageDown") {
            event.preventDefault();
            goToSlide(activeSlide + 1);
          } else if (event.key === "ArrowUp" || event.key === "PageUp") {
            event.preventDefault();
            goToSlide(activeSlide - 1);
          }
        });

        // Native-feeling vertical drag & swipe directly on the iPhone OLED viewport
        let pointerActive = false;
        let dragStartY = 0;
        let dragDeltaY = 0;
        let dragStartTime = 0;
        let activePointerId = -1;

        viewport.addEventListener("pointerdown", (event) => {
          if (event.pointerType === "mouse" && event.button !== 0) return;
          pointerActive = true;
          activePointerId = event.pointerId;
          dragStartY = event.clientY;
          dragDeltaY = 0;
          dragStartTime = performance.now();
          viewport.classList.add("is-dragging");
          viewport.setPointerCapture?.(event.pointerId);
        });

        viewport.addEventListener("pointermove", (event) => {
          if (!pointerActive || event.pointerId !== activePointerId) return;
          dragDeltaY = event.clientY - dragStartY;
          const h = viewport.clientHeight || 520;
          const pct = (dragDeltaY / h) * 100;
          const clampedPct = Math.max(-42, Math.min(42, pct));
          track.style.transform = `translate3d(0, ${-activeSlide * 100 + clampedPct}%, 0)`;
        });

        function finishDrag(event) {
          if (!pointerActive || event.pointerId !== activePointerId) return;
          pointerActive = false;
          viewport.classList.remove("is-dragging");
          viewport.releasePointerCapture?.(event.pointerId);

          const dt = Math.max(1, performance.now() - dragStartTime);
          const velocity = Math.abs(dragDeltaY) / dt;
          if (Math.abs(dragDeltaY) > 42 || (Math.abs(dragDeltaY) > 18 && velocity > 0.35)) {
            goToSlide(dragDeltaY < 0 ? activeSlide + 1 : activeSlide - 1);
          } else {
            goToSlide(activeSlide);
          }
          dragDeltaY = 0;
        }

        viewport.addEventListener("pointerup", finishDrag);
        viewport.addEventListener("pointercancel", finishDrag);
      }

      // Subtle 3D specular tilt & flanking phone depth parallax on desktop pointer hover
      if (
        phoneStage &&
        window.matchMedia("(pointer: fine)").matches &&
        !motionPreference.matches
      ) {
        phoneStage.addEventListener(
          "pointermove",
          (event) => {
            const rect = phoneStage.getBoundingClientRect();
            if (!rect.width || !rect.height) return;
            const nx = (event.clientX - rect.left) / rect.width - 0.5;
            const ny = (event.clientY - rect.top) / rect.height - 0.5;
            phoneStage.style.setProperty("--tx", `${(nx * 9).toFixed(2)}deg`);
            phoneStage.style.setProperty("--ty", `${(-ny * 7).toFixed(2)}deg`);
            phoneStage.style.setProperty("--px", `${(nx * -18).toFixed(2)}px`);
            phoneStage.style.setProperty("--py", `${(ny * -14).toFixed(2)}px`);
          },
          { passive: true },
        );
        phoneStage.addEventListener("pointerleave", () => {
          phoneStage.style.setProperty("--tx", "0deg");
          phoneStage.style.setProperty("--ty", "0deg");
          phoneStage.style.setProperty("--px", "0px");
          phoneStage.style.setProperty("--py", "0px");
        });
      }

      if ("IntersectionObserver" in window) {
        new IntersectionObserver(
          ([entry]) => {
            explorerVisible = entry.isIntersecting;
            syncSlideVideos();
          },
          { threshold: 0.15 },
        ).observe(explorer);
      }

      document.addEventListener("visibilitychange", syncSlideVideos);
      motionPreference.addEventListener?.("change", syncSlideVideos);
      goToSlide(0);
    }
  }

  // Gentle scroll reveal for editorial sections
  if ("IntersectionObserver" in window && !motionPreference.matches) {
    const revealNodes = document.querySelectorAll("[data-reveal]");
    const revealObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          entry.target.classList.remove("reveal-pending");
          entry.target.classList.add("reveal-done");
          revealObserver.unobserve(entry.target);
        });
      },
      { threshold: 0.08, rootMargin: "0px 0px -24px 0px" },
    );
    revealNodes.forEach((node) => {
      node.classList.add("reveal-pending");
      revealObserver.observe(node);
    });
  }

  async function copyText(text) {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }
    const area = document.createElement("textarea");
    area.value = text;
    area.setAttribute("readonly", "");
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    document.execCommand("copy");
    area.remove();
  }

  // One-click copy for contact@slop.game
  document.querySelectorAll("[data-copy-email]").forEach((button) => {
    let resetTimer = 0;
    const defaultLabel = button.textContent?.trim() || "Copy email";
    button.addEventListener("click", async () => {
      const email = button.getAttribute("data-copy-email") || "contact@slop.game";
      try {
        await copyText(email);
        button.textContent = "Copied";
        window.clearTimeout(resetTimer);
        resetTimer = window.setTimeout(() => {
          button.textContent = defaultLabel;
        }, 2000);
      } catch {
        window.location.href = `mailto:${email}`;
      }
    });
  });

  // Instant Contact Us -> contact@slop.game (opens email draft + Gmail/Outlook/Copy actions)
  const contactForm = document.querySelector("[data-contact-form]");
  if (contactForm) {
    const statusEl = contactForm.querySelector("[data-contact-status]");

    contactForm.addEventListener("submit", (event) => {
      event.preventDefault();
      if (!contactForm.reportValidity()) return;

      const formData = new FormData(contactForm);
      const email = String(formData.get("email") || "").trim();
      const link = String(formData.get("link") || "").trim();
      const message = String(formData.get("message") || "").trim();

      const to = "contact@slop.game";
      const subject = `AI Slop Inc. — ${email}`;
      const bodyLines = [
        `From: ${email}`,
        link ? `Link: ${link}` : null,
        "",
        message,
      ].filter((line) => line !== null);
      const bodyText = bodyLines.join("\n");

      const mailtoHref = `mailto:${to}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`;
      const gmailHref = `https://mail.google.com/mail/?view=cm&fs=1&to=${encodeURIComponent(to)}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`;
      const outlookHref = `https://outlook.live.com/mail/0/deeplink/compose?to=${encodeURIComponent(to)}&subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`;

      window.location.href = mailtoHref;

      if (statusEl) {
        const heading = document.createElement("span");
        heading.textContent = "Send via";

        const actions = document.createElement("div");
        actions.className = "contact-form__status-actions";

        const gmailLink = document.createElement("a");
        gmailLink.href = gmailHref;
        gmailLink.target = "_blank";
        gmailLink.rel = "noreferrer";
        gmailLink.textContent = "Gmail ↗";

        const outlookLink = document.createElement("a");
        outlookLink.href = outlookHref;
        outlookLink.target = "_blank";
        outlookLink.rel = "noreferrer";
        outlookLink.textContent = "Outlook ↗";

        const copyBtn = document.createElement("button");
        copyBtn.type = "button";
        copyBtn.textContent = "Copy";
        copyBtn.addEventListener("click", async () => {
          try {
            await copyText(`To: ${to}\nSubject: ${subject}\n\n${bodyText}`);
            copyBtn.textContent = "Copied";
            window.setTimeout(() => {
              copyBtn.textContent = "Copy message";
            }, 2000);
          } catch {
            // ignore
          }
        });

        actions.append(gmailLink, outlookLink, copyBtn);
        statusEl.replaceChildren(heading, actions);
        statusEl.hidden = false;
      }
    });
  }
})();
