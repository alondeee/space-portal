function initDownloadButtons() {
  document.querySelectorAll(".download-btn").forEach((btn) => {
    btn.addEventListener("click", function (e) {
      e.preventDefault();
      e.stopPropagation();

      const imageUrl = this.getAttribute("data-image");

      const fileName = imageUrl.split("/").pop();

      const link = document.createElement("a");
      link.href = imageUrl;
      link.download = fileName || "space-image.jpg";
      link.target = "_blank";

      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);

      const originalHTML = this.innerHTML;
      this.innerHTML = '<i class="fas fa-check"></i>';
      this.style.background = "rgba(0, 200, 0, 0.7)";

      setTimeout(() => {
        this.innerHTML = originalHTML;
        this.style.background = "";
      }, 1000);
    });
  });
}

function initScrollIndicator() {
  const scrollIndicator = document.querySelector(".scroll-indicator");

  if (scrollIndicator) {
    scrollIndicator.addEventListener("click", function () {
      window.scrollTo({
        top: window.innerHeight,
        behavior: "smooth",
      });
    });

    window.addEventListener("scroll", function () {
      if (window.scrollY > 100) {
        scrollIndicator.style.opacity = "0";
      } else {
        scrollIndicator.style.opacity = "1";
      }
    });
  }
}

function initScrollAnimations() {
  const observerOptions = {
    root: null,
    rootMargin: "0px",
    threshold: 0.1,
  };

  const observer = new IntersectionObserver(function (entries) {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.classList.add("animated");
      }
    });
  }, observerOptions);

  document.querySelectorAll(".animate-on-scroll").forEach((el) => {
    observer.observe(el);
  });
}

function initInteractiveElements() {
  const buttons = document.querySelectorAll(".interactive-btn");

  buttons.forEach((button) => {
    button.addEventListener("click", function () {
      this.classList.toggle("active");
    });
  });
  const tooltips = document.querySelectorAll("[data-tooltip]");

  tooltips.forEach((element) => {
    element.addEventListener("mouseenter", function () {
      const tooltipText = this.getAttribute("data-tooltip");
      showTooltip(this, tooltipText);
    });

    element.addEventListener("mouseleave", hideTooltip);
  });
}

function initQuiz() {
  console.log("Initializing quiz...");
  const quizQuestions = document.querySelectorAll(".quiz-question");
  const quizOptions = document.querySelectorAll(".quiz-option");
  const scoreDisplay = document.getElementById("quiz-score");

  let score = 0;
  let answered = 0;
  const totalQuestions = quizQuestions.length;

  if (quizQuestions.length > 0) {
    quizOptions.forEach((option) => {
      option.addEventListener("click", function () {
        if (this.classList.contains("answered")) return;

        const isCorrect = this.dataset.correct === "true";
        const question = this.closest(".quiz-question");
        question.querySelectorAll(".quiz-option").forEach((opt) => {
          opt.classList.add("answered");
          opt.style.pointerEvents = "none";
        });
        if (isCorrect) {
          this.classList.add("correct");
          score++;
        } else {
          this.classList.add("incorrect");
          question
            .querySelector('[data-correct="true"]')
            .classList.add("correct");
        }

        answered++;
        if (scoreDisplay) {
          scoreDisplay.textContent = `Score: ${score}/${totalQuestions}`;
        }
        if (answered === totalQuestions) {
          setTimeout(() => {
            alert(`Quiz Complete!\nYou scored ${score}/${totalQuestions}`);
          }, 500);
        }
      });
    });
  }
}

function initLazyLoading() {
  if ("IntersectionObserver" in window) {
    const lazyImages = document.querySelectorAll(".lazy-image");

    const imageObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          const img = entry.target;
          img.src = img.dataset.src;
          img.classList.add("loaded");
          imageObserver.unobserve(img);
        }
      });
    });

    lazyImages.forEach((img) => imageObserver.observe(img));
  } else {
    const lazyImages = document.querySelectorAll(".lazy-image");

    const lazyLoad = () => {
      lazyImages.forEach((img) => {
        if (img.getBoundingClientRect().top < window.innerHeight + 100) {
          img.src = img.dataset.src;
          img.classList.add("loaded");
        }
      });
    };
    lazyLoad();
    window.addEventListener("scroll", lazyLoad);
    window.addEventListener("resize", lazyLoad);
  }
}

function initGallery() {
  console.log("Initializing gallery...");
  initLazyLoading();
  initSimpleSidePanel();
  initDownloadButtons();
}

function initSimpleSidePanel() {
  const sidePanel = document.getElementById("sidePanel");
  const panelImage = document.getElementById("panelImage");
  const closeBtn = document.getElementById("closePanel");
  const panelOverlay = document.getElementById("panelOverlay");

  if (!sidePanel) {
    console.log("Side panel not found in HTML");
    return;
  }

  document.querySelectorAll(".gallery-item img").forEach((img) => {
    img.addEventListener("click", function (e) {
      e.stopPropagation(); // Prevent event bubbling

      const imageSrc = this.dataset.src || this.src;
      panelImage.src = imageSrc;
      panelImage.alt = this.alt;
      sidePanel.classList.add("active");
      if (panelOverlay) panelOverlay.classList.add("active");
      document.body.style.overflow = "hidden"; // Prevent scrolling
    });
  });
  if (closeBtn) {
    closeBtn.addEventListener("click", closePanel);
  }

  if (panelOverlay) {
    panelOverlay.addEventListener("click", closePanel);
  }

  document.addEventListener("keydown", function (e) {
    if (e.key === "Escape" && sidePanel.classList.contains("active")) {
      closePanel();
    }
  });

  function closePanel() {
    sidePanel.classList.remove("active");
    if (panelOverlay) panelOverlay.classList.remove("active");
    document.body.style.overflow = ""; // Re-enable scrolling
  }
  sidePanel.addEventListener("click", function (e) {
    if (e.target === sidePanel || e.target.classList.contains("side-panel")) {
      closePanel();
    }
  });
}

function initSlideshow() {
  const slides = document.querySelectorAll(".slide");
  const dots = document.querySelectorAll(".dot");
  let currentSlide = 0;
  let slideInterval;
  const prevArrow = document.querySelector(".prev-arrow");
  const nextArrow = document.querySelector(".next-arrow");

  if (slides.length === 0) {
    console.log("No slides found for slideshow");
    return;
  }

  function showSlide(n) {
    slides.forEach((slide) => slide.classList.remove("active"));
    dots.forEach((dot) => dot.classList.remove("active"));

    if (n >= slides.length) currentSlide = 0;
    if (n < 0) currentSlide = slides.length - 1;

    slides[currentSlide].classList.add("active");
    if (dots[currentSlide]) dots[currentSlide].classList.add("active");
  }

  function startSlideshow() {
    slideInterval = setInterval(nextSlide, 5000); // Change slide every 5 seconds
  }

  function stopSlideshow() {
    clearInterval(slideInterval);
  }

  function nextSlide() {
    currentSlide++;
    showSlide(currentSlide);
  }

  function prevSlide() {
    currentSlide--;
    showSlide(currentSlide);
  }

  showSlide(currentSlide);
  startSlideshow();

  dots.forEach((dot, index) => {
    dot.addEventListener("click", () => {
      currentSlide = index;
      showSlide(currentSlide);
      stopSlideshow();
      startSlideshow();
    });
  });

  if (prevArrow) {
    prevArrow.addEventListener("click", () => {
      prevSlide();
      stopSlideshow();
      startSlideshow();
    });
  }

  if (nextArrow) {
    nextArrow.addEventListener("click", () => {
      nextSlide();
      stopSlideshow();
      startSlideshow();
    });
  }

  document.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") {
      prevSlide();
      stopSlideshow();
      startSlideshow();
    }
    if (e.key === "ArrowRight") {
      nextSlide();
      stopSlideshow();
      startSlideshow();
    }
  });

  const slideshowContainer = document.querySelector(".slideshow");
  if (slideshowContainer) {
    slideshowContainer.addEventListener("mouseenter", stopSlideshow);
    slideshowContainer.addEventListener("mouseleave", startSlideshow);
  }
}

// const form = document.getElementById('form');
// const submitBtn = form.querySelector('button[type="submit"]');

// form.addEventListener('submit', async (e) => {
//     e.preventDefault();

//     const formData = new FormData(form);
//     formData.append("access_key", "35c11cf2-b360-4b1c-b9f0-24a3b0342a29");

//     const originalText = submitBtn.textContent;

//     submitBtn.textContent = "Sending...";
//     submitBtn.disabled = true;

//     try {
//         const response = await fetch("https://api.web3forms.com/submit", {
//             method: "POST",
//             body: formData
//         });

//         const data = await response.json();

//         if (response.ok) {
//             alert("Success! Your message has been sent.");
//             form.reset();
//         } else {
//             alert("Error: " + data.message);
//         }

//     } catch (error) {
//         alert("Something went wrong. Please try again.");
//     } finally {
//         submitBtn.textContent = originalText;
//         submitBtn.disabled = false;
//     }
// });

// function initContactForm() {
//   const contactForm = document.getElementById("contact-form");

//   if (contactForm) {
//     contactForm.addEventListener("submit", async function (event) {
//       event.preventDefault();

//       const formData = new FormData(contactForm);

//       try {
//         const response = await fetch("https://api.web3forms.com/submit", {
//           method: "POST",
//           body: formData
//         });

//         const result = await response.json();

//         if (result.success) {
//           alert("Thank you for your message! We will get back to you soon.");
//           contactForm.reset();
//         } else {
//           alert("Error: " + result.message);
//         }
//       } catch (error) {
//         alert("Network error. Please try again later.");
//       }
//     });
//   }
// }

function initContactForm() {
  const form = document.getElementById("contact-form");
  const result = document.getElementById("result");

  if (form) {
    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      if (result) result.innerHTML = "Sending...";

      try {
        const response = await fetch("https://web3forms.com", {
          method: "POST",
          body: new FormData(form),
        });

        const data = await response.json();

        if (data.success) {
          if (result) result.innerHTML = "Form Submitted Successfully!";
          form.reset();
        } else {
          if (result) result.innerHTML = data.message;
        }
      } catch (error) {
        if (result)
          result.innerHTML = "Something went wrong. Please try again.";
      }
    });
  }
}

function initThemeToggle() {
  const themeToggle = document.getElementById("theme-toggle");
  const sunIcon = document.querySelector(".fa-sun");
  const moonIcon = document.querySelector(".fa-moon");

  if (!themeToggle) {
    console.log("Theme toggle button not found");
    return;
  }

  const prefersDarkScheme = window.matchMedia("(prefers-color-scheme: dark)");
  const savedTheme = localStorage.getItem("theme");

  if (savedTheme === "light" || (!savedTheme && prefersDarkScheme.matches)) {
    document.documentElement.setAttribute("data-theme", "light");
    if (sunIcon) sunIcon.style.display = "block";
    if (moonIcon) moonIcon.style.display = "none";
  } else {
    document.documentElement.setAttribute("data-theme", "dark");
    if (sunIcon) sunIcon.style.display = "none";
    if (moonIcon) moonIcon.style.display = "block";
  }

  themeToggle.addEventListener("click", function () {
    const currentTheme = document.documentElement.getAttribute("data-theme");

    if (currentTheme === "dark") {
      document.documentElement.setAttribute("data-theme", "light");
      localStorage.setItem("theme", "light");
      if (sunIcon) sunIcon.style.display = "block";
      if (moonIcon) moonIcon.style.display = "none";
    } else {
      document.documentElement.setAttribute("data-theme", "dark");
      localStorage.setItem("theme", "dark");
      if (sunIcon) sunIcon.style.display = "none";
      if (moonIcon) moonIcon.style.display = "block";
    }

    this.style.transform = "scale(1.2) rotate(180deg)";
    setTimeout(() => {
      this.style.transform = "";
    }, 300);
  });

  prefersDarkScheme.addEventListener("change", (e) => {
    if (!localStorage.getItem("theme")) {
      if (e.matches) {
        document.documentElement.setAttribute("data-theme", "dark");
      } else {
        document.documentElement.setAttribute("data-theme", "light");
      }
    }
  });
}

document.addEventListener("DOMContentLoaded", function () {
  setTimeout(() => {
    initScrollIndicator();
    initScrollAnimations();
    initInteractiveElements();
    initSlideshow();
    initThemeToggle();
    initSearch(); // ADD THIS LINE
    initQuiz();
    // initContactForm();

    if (window.location.pathname.includes("quiz")) {
      initQuiz();
    }

    if (window.location.pathname.includes("gallery")) {
      initGallery();
    }

    console.log("✓ Page-specific scripts loaded");
  }, 300);
});

function generateCSRFToken() {
  const token = {
    value: Math.random().toString(36).substring(2) + Date.now().toString(36),
    expires: Date.now() + 3600000,
  };

  sessionStorage.setItem("csrf_token", JSON.stringify(token));
  return token.value;
}

function validateCSRFToken(submittedToken) {
  const stored = JSON.parse(sessionStorage.getItem("csrf_token"));

  if (!stored) return false;
  if (Date.now() > stored.expires) {
    sessionStorage.removeItem("csrf_token");
    return false;
  }
  return submittedToken === stored.value;
}

if (window.top !== window.self) {
  document.write = null;
  window.top.location = window.self.location;
}
