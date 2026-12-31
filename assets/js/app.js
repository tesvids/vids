const grid = document.getElementById("videoGrid");
const loading = document.getElementById("loadingGrid");
const template = document.getElementById("videoTemplate");

const categoryFilters =
  document.getElementById("categoryFilters");

const allCategoriesSelect =
  document.getElementById("allCategoriesSelect");

let VIDEO_DATABASE = [];
let FILTERED_DATABASE = [];
let currentSearch = "";
let currentCategory =
  new URLSearchParams(window.location.search).get("category") || "";

/*
 * Urutan kategori mengikuti tampilan pada foto.
 * Kategori lain yang tidak tercantum akan ditempatkan di bagian akhir.
 */
const CATEGORY_ORDER = [
  "Blowjob",
  "Brunette",
  "Toys",
  "Big Ass",
  "BBW",
  "Interracial",
  "Latina",
  "Tattoos",
  "Big Boobs",
  "Threesome",
  "Ebony",
  "Redhead",
  "Outdoor",
  "Blonde",
  "POV",
  "Solo",
  "Only Fans"
];

/* ================= SORT VIDEOS ================= */

function sortNewestFirst(videos) {
  return [...videos].sort((a, b) => {
    const numA = Number(
      String(a.id).match(/\d+/)?.[0] || 0
    );

    const numB = Number(
      String(b.id).match(/\d+/)?.[0] || 0
    );

    return numB - numA;
  });
}

/* ================= LOAD DATABASE ================= */

async function loadVideos() {
  try {
    const response = await fetch(
      "assets/data/videos.json",
      {
        cache: "no-store"
      }
    );

    if (!response.ok) {
      throw new Error("videos.json not found");
    }

    const data = await response.json();

    VIDEO_DATABASE = sortNewestFirst(
      data.videos || []
    );

    renderCategoryFilters();
    applyFilters();

  } catch (err) {
    console.error(err);

    if (loading) {
      loading.style.display = "none";
    }

    grid.innerHTML = `
      <div class="empty-state">
        <p>Failed to load videos.</p>
      </div>
    `;
  }
}

/* ================= RENDER VIDEOS ================= */

function renderVideos(list) {
  if (loading) {
    loading.style.display = "none";
  }

  grid.innerHTML = "";

  if (!list.length) {
    grid.innerHTML = `
      <div class="empty-state">
        <p>No videos found.</p>
      </div>
    `;

    return;
  }

  list.forEach(video => {
    const clone = template.content.cloneNode(true);

    clone.querySelector(".thumb").src =
      video.thumb;

    clone.querySelector(".thumb").alt =
      video.title;

    clone.querySelector(".duration").textContent =
      video.duration;

    clone.querySelector(".title").textContent =
      video.title;

    clone.querySelector(".views").textContent =
      `${video.views} Views`;

    clone.querySelector(".video-link").href =
      `watch.html?id=${encodeURIComponent(video.id)}`;

    grid.appendChild(clone);
  });
}

/* ================= CATEGORIES & SEARCH ================= */

function getCategories(video) {
  const raw = Array.isArray(video.categories)
    ? video.categories
    : video.category
      ? [video.category]
      : [];

  return [
    ...new Set(
      raw
        .map(value => String(value).trim())
        .filter(Boolean)
    )
  ];
}

function getCategoryOrder(category) {
  return CATEGORY_ORDER.findIndex(item => {
    return item.toLowerCase() ===
      category.toLowerCase();
  });
}

function sortCategories(categories) {
  return categories.sort((a, b) => {
    const orderA = getCategoryOrder(a);
    const orderB = getCategoryOrder(b);

    if (orderA === -1 && orderB === -1) {
      return a.localeCompare(b);
    }

    if (orderA === -1) {
      return 1;
    }

    if (orderB === -1) {
      return -1;
    }

    return orderA - orderB;
  });
}

function createCategoryButton(label, category) {
  const button = document.createElement("button");

  button.type = "button";
  button.className = "category-chip";
  button.textContent = label;
  button.dataset.category = category;

  button.addEventListener("click", () => {
    setCategory(category);
  });

  return button;
}

function renderCategoryFilters() {
  if (!categoryFilters) {
    return;
  }

  const categories = sortCategories([
    ...new Set(
      VIDEO_DATABASE.flatMap(getCategories)
    )
  ]);

  categoryFilters.innerHTML = "";

  /*
   * Tombol All ditambahkan secara manual.
   * Tombol ini juga akan disalin ke menu hamburger.
   */
  categoryFilters.appendChild(
    createCategoryButton("All", "")
  );

  /*
   * Semua kategori ditampilkan di bawah kolom pencarian.
   * Pengaturan scroll horizontal sudah ditangani oleh CSS.
   */
  categories.forEach(category => {
    categoryFilters.appendChild(
      createCategoryButton(category, category)
    );
  });

  /*
   * Dropdown tetap tersedia untuk kompatibilitas,
   * tetapi selalu disembunyikan.
   */
  if (allCategoriesSelect) {
    allCategoriesSelect.innerHTML =
      '<option value="">All categories</option>';

    categories.forEach(category => {
      const option =
        document.createElement("option");

      option.value = category;
      option.textContent = category;

      allCategoriesSelect.appendChild(option);
    });

    allCategoriesSelect.hidden = true;

    allCategoriesSelect.onchange = () => {
      setCategory(allCategoriesSelect.value);
    };
  }

  updateCategoryButtons();
}

function updateCategoryButtons() {
  document
    .querySelectorAll(".category-chip")
    .forEach(button => {
      const active =
        (button.dataset.category || "") ===
        currentCategory;

      button.classList.toggle("active", active);

      button.setAttribute(
        "aria-pressed",
        active ? "true" : "false"
      );
    });

  if (allCategoriesSelect) {
    const optionExists = [
      ...allCategoriesSelect.options
    ].some(option => {
      return option.value === currentCategory;
    });

    allCategoriesSelect.value =
      optionExists && currentCategory
        ? currentCategory
        : "";
  }
}

function setCategory(category) {
  currentCategory = category || "";

  updateCategoryButtons();
  applyFilters();

  const url = new URL(window.location.href);

  if (currentCategory) {
    url.searchParams.set(
      "category",
      currentCategory
    );
  } else {
    url.searchParams.delete("category");
  }

  history.replaceState({}, "", url);
}

function applyFilters() {
  const keyword =
    currentSearch.trim().toLowerCase();

  FILTERED_DATABASE = VIDEO_DATABASE.filter(video => {
    const titleMatch =
      !keyword ||
      String(video.title || "")
        .toLowerCase()
        .includes(keyword);

    const categoryMatch =
      !currentCategory ||
      getCategories(video).some(category => {
        return (
          category.toLowerCase() ===
          currentCategory.toLowerCase()
        );
      });

    return titleMatch && categoryMatch;
  });

  renderVideos(FILTERED_DATABASE);
  updateCategoryButtons();
}

/* ================= PUBLIC FILTER FUNCTIONS ================= */

window.filterVideos = function(keyword) {
  currentSearch = String(keyword || "");
  applyFilters();
};

window.filterByCategory = function(category) {
  setCategory(category);
};

/* ================= INIT ================= */

loadVideos();
