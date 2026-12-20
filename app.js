(() => {
  // Public Supabase project endpoint + publishable key (insert-only via RLS on public.waitlist)
  const SUPABASE_URL = "https://fzkfshdyvbkqxscilvnf.supabase.co";
  const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_NpyQvXTeHhOcvpNpUXG1DA_26G2lEJ8";
  const WAITLIST_ENDPOINT = `${SUPABASE_URL}/rest/v1/waitlist`;

  const form = document.getElementById("waitlist-form");
  const emailInput = document.getElementById("waitlist-email");
  const zipInput = document.getElementById("waitlist-zip");
  const submitBtn = document.getElementById("waitlist-submit");
  const submitLabel = submitBtn.querySelector(".btn-label");
  const formNote = document.getElementById("form-note");
  const feedbackEl = document.getElementById("form-feedback");
  const shareRow = document.getElementById("share-row");
  const shareBtn = document.getElementById("share-btn");
  const roleButtons = document.querySelectorAll(".role-btn");
  const salonCtaBtn = document.getElementById("salon-cta-btn");

  let selectedRole = "user";

  // Read attribution params (?utm_source=tiktok, ?ref=share, etc.)
  const params = new URLSearchParams(window.location.search);
  const attribution = {
    source: (params.get("utm_source") || params.get("ref") || "waitlist-web").trim().slice(0, 100),
    utm_medium: (params.get("utm_medium") || "").trim().slice(0, 100) || null,
    utm_campaign: (params.get("utm_campaign") || "").trim().slice(0, 100) || null,
  };

  function setRole(role) {
    selectedRole = role === "salon" ? "salon" : "user";
    roleButtons.forEach((btn) => {
      const isActive = btn.dataset.role === selectedRole;
      btn.classList.toggle("active", isActive);
      btn.setAttribute("aria-selected", String(isActive));
    });

    if (selectedRole === "salon") {
      emailInput.placeholder = "Salon or nail tech email";
      zipInput.placeholder = "91356";
      submitLabel.textContent = "Claim Free Founding Salon Spot";
      formNote.textContent = "Free early featured placement for founding LA salons & nail artists.";
    } else {
      emailInput.placeholder = "Enter your email for early access";
      zipInput.placeholder = "ZIP (opt.)";
      submitLabel.textContent = "Join the Free iOS Waitlist";
      formNote.textContent = "Free on iOS · No spam · Just your early invite when TestFlight opens.";
    }
  }

  roleButtons.forEach((btn) => {
    btn.addEventListener("click", () => setRole(btn.dataset.role));
  });

  // Allow deep-linking salons directly with ?role=salon
  if (params.get("role") === "salon") {
    setRole("salon");
  }

  if (salonCtaBtn) {
    salonCtaBtn.addEventListener("click", () => {
      setRole("salon");
      document.getElementById("waitlist").scrollIntoView({ behavior: "smooth", block: "center" });
      setTimeout(() => emailInput.focus(), 350);
    });
  }

  // Keep ZIP numeric only
  zipInput.addEventListener("input", () => {
    zipInput.value = zipInput.value.replace(/\D/g, "").slice(0, 5);
  });

  function showFeedback(type, message) {
    feedbackEl.className = `form-feedback ${type}`;
    feedbackEl.textContent = message;
    feedbackEl.hidden = false;
  }

  function isValidEmail(email) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) && email.length <= 254;
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    feedbackEl.hidden = true;

    const email = emailInput.value.trim().toLowerCase();
    const zip = zipInput.value.trim();

    if (!isValidEmail(email)) {
      showFeedback("error", "Please enter a valid email address.");
      emailInput.focus();
      return;
    }

    if (zip && !/^\d{5}$/.test(zip)) {
      showFeedback("error", "ZIP code should be 5 digits (or leave it blank).");
      zipInput.focus();
      return;
    }

    submitBtn.disabled = true;
    submitBtn.classList.add("loading");

    const payload = {
      email,
      role: selectedRole,
      zip_code: zip || null,
      source: attribution.source,
      utm_medium: attribution.utm_medium,
      utm_campaign: attribution.utm_campaign,
    };

    try {
      const res = await fetch(WAITLIST_ENDPOINT, {
        method: "POST",
        headers: {
          apikey: SUPABASE_PUBLISHABLE_KEY,
          "Content-Type": "application/json",
          Prefer: "return=minimal",
        },
        body: JSON.stringify(payload),
      });

      if (res.status === 201 || res.status === 200) {
        const msg =
          selectedRole === "salon"
            ? "You're on the founding salon list! We'll email you soon about free early placement in Glazed."
            : "You're on the Glazed waitlist! We'll send your iOS early-access invite as soon as TestFlight opens.";
        showFeedback("success", msg);
        shareRow.hidden = false;
        emailInput.value = "";
        zipInput.value = "";
      } else if (res.status === 409) {
        showFeedback("info", "You're already on the waitlist! Watch your inbox for your early-access invite.");
        shareRow.hidden = false;
      } else {
        showFeedback("error", "Something went wrong saving your spot. Please try again in a moment.");
      }
    } catch {
      showFeedback("error", "Could not connect right now. Please check your connection and try again.");
    } finally {
      submitBtn.disabled = false;
      submitBtn.classList.remove("loading");
    }
  });

  // Share button
  if (shareBtn) {
    shareBtn.addEventListener("click", async () => {
      const shareUrl = `${window.location.origin}${window.location.pathname}?ref=share`;
      const shareData = {
        title: "Glazed — Live AR Nail Try-On",
        text: "Try nail designs on your real hand before your salon appointment. Join the Glazed iOS waitlist:",
        url: shareUrl,
      };

      if (navigator.share) {
        try {
          await navigator.share(shareData);
          return;
        } catch {
          // User canceled share sheet; fall through quietly
          return;
        }
      }

      try {
        await navigator.clipboard.writeText(shareUrl);
        shareBtn.textContent = "Invite link copied!";
        setTimeout(() => {
          shareBtn.textContent = "Share Glazed with a friend";
        }, 2500);
      } catch {
        shareBtn.textContent = shareUrl;
      }
    });
  }

  // Interactive Phone Preview Switcher
  const phoneImg = document.getElementById("phone-img");
  const phoneVideo = document.getElementById("phone-video");
  const switchPills = document.querySelectorAll(".switch-pill");

  switchPills.forEach((pill) => {
    pill.addEventListener("click", () => {
      switchPills.forEach((p) => p.classList.remove("active"));
      pill.classList.add("active");

      if (pill.dataset.mode === "video") {
        phoneImg.hidden = true;
        phoneVideo.hidden = false;
        phoneVideo.currentTime = 0;
        phoneVideo.play().catch(() => {});
      } else {
        phoneVideo.pause();
        phoneVideo.hidden = true;
        phoneImg.src = pill.dataset.src;
        phoneImg.alt = pill.dataset.alt || "Glazed app preview";
        phoneImg.hidden = false;
      }
    });
  });
})();
