/* =========================================================
 * 1. 데이터베이스 이관용 핵심 데이터 배열 (상품 & 회원 등급)
 * ========================================================= */
const PRODUCTS = [
  {
    id: 1,
    name: "오방색 야채 듬뿍 김밥",
    category: "프리미엄 김밥",
    price: 5500,
    stock: 30,
    image: "./img/prod1.png",
    desc: "당근·시금치·계란지단·우엉·흑미밥으로 오방색 영양을 채운 밥먹자 시그니처 김밥"
  },
  {
    id: 2,
    name: "직화 제육 쌈 김밥",
    category: "프리미엄 김밥",
    price: 6800,
    stock: 25,
    image: "./img/prod2.png",
    desc: "불향 가득한 국내산 제육과 향긋한 깻잎을 말아 점심 한 끼로 든든한 김밥"
  },
  {
    id: 3,
    name: "에그마요 크루아상 샌드위치",
    category: "수제 샌드위치",
    price: 7200,
    stock: 20,
    image: "./img/prod3.png",
    desc: "버터 풍미 가득한 크루아상에 부드러운 유정란 에그마요와 아삭한 오이를 듬뿍 채웠습니다"
  },
  {
    id: 4,
    name: "닭가슴살 아보카도 클럽 샌드위치",
    category: "수제 샌드위치",
    price: 8500,
    stock: 18,
    image: "./img/prod4.png",
    desc: "오후 회의에도 졸리지 않는 고단백 저탄수 오피스 맞춤 클럽 샌드위치"
  },
  {
    id: 5,
    name: "칼퇴 기원 1인 오피스 런치 세트",
    category: "오피스 세트",
    price: 11500,
    stock: 15,
    image: "./img/prod5.png",
    desc: "오방색 김밥 + 샌드위치 + 제철 과일 + 유자 에이드 구성의 베스트 세트"
  },
  {
    id: 6,
    name: "팀 회의용 모둠 케이터링 박스 (4인)",
    category: "오피스 세트",
    price: 38000,
    stock: 10,
    image: "./img/prod6.png",
    desc: "미팅·세미나에 딱 맞는 개별 포장 4인용 프리미엄 김밥·샌드위치 모둠 박스"
  },
  {
    id: 7,
    name: "상큼 유자 스파클링 에이드",
    category: "음료·사이드",
    price: 4200,
    stock: 40,
    image: "./img/prod7.png",
    desc: "식후 식곤증을 날려주는 향긋한 유자청과 톡 쏘는 탄산의 조화"
  },
  {
    id: 8,
    name: "단호박 크림 컵스프",
    category: "음료·사이드",
    price: 4500,
    stock: 35,
    image: "./img/prod8.png",
    desc: "김밥, 샌드위치와 찰떡궁합인 따뜻하고 부드러운 국내산 단호박 컵스프"
  }
];

const MEMBERSHIP_GRADES = [
  { level: 1, name: "새싹 사원", minSpent: 0, rate: 0.01, rateText: "1%" },
  { level: 2, name: "열정 대리", minSpent: 50000, rate: 0.03, rateText: "3%" },
  { level: 3, name: "든든 과장", minSpent: 150000, rate: 0.05, rateText: "5%" },
  { level: 4, name: "전설 팀장", minSpent: 300000, rate: 0.07, rateText: "7%" }
];

const SIGNUP_BONUS_POINT = 3000;

/* =========================================================
 * 2. 로컬 저장소 상태 관리 (추후 DB API로 교체 가능)
 * ========================================================= */
const STORAGE_KEYS = {
  USERS: "bobmeokja_users",
  SESSION: "bobmeokja_session",
  CART: "bobmeokja_cart",
  STOCK: "bobmeokja_stock"
};

let state = {
  products: loadProductsWithStock(),
  users: JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || "[]"),
  currentUserId: localStorage.getItem(STORAGE_KEYS.SESSION) || null,
  cart: JSON.parse(localStorage.getItem(STORAGE_KEYS.CART) || "[]"),
  selectedCategory: "전체",
  searchKeyword: "",
  currentSlide: 0
};

function loadProductsWithStock() {
  const savedStock = JSON.parse(localStorage.getItem(STORAGE_KEYS.STOCK) || "{}");
  return PRODUCTS.map((item) => ({
    ...item,
    stock: typeof savedStock[item.id] === "number" ? savedStock[item.id] : item.stock
  }));
}

function saveState() {
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(state.users));
  if (state.currentUserId) {
    localStorage.setItem(STORAGE_KEYS.SESSION, state.currentUserId);
  } else {
    localStorage.removeItem(STORAGE_KEYS.SESSION);
  }
  localStorage.setItem(STORAGE_KEYS.CART, JSON.stringify(state.cart));
  const stockMap = {};
  state.products.forEach((p) => {
    stockMap[p.id] = p.stock;
  });
  localStorage.setItem(STORAGE_KEYS.STOCK, JSON.stringify(stockMap));
}

function getCurrentUser() {
  return state.users.find((u) => u.id === state.currentUserId) || null;
}

function getUserGrade(totalSpent) {
  let matched = MEMBERSHIP_GRADES[0];
  for (const grade of MEMBERSHIP_GRADES) {
    if (totalSpent >= grade.minSpent) {
      matched = grade;
    }
  }
  return matched;
}

function formatPrice(num) {
  return Number(num).toLocaleString("ko-KR") + "원";
}

function formatPoint(num) {
  return Number(num).toLocaleString("ko-KR") + "P";
}

function escapeHtml(text) {
  return String(text)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

/* =========================================================
 * 3. 히어로 슬라이더 (6초마다 4장 교차)
 * ========================================================= */
let slideTimer = null;

function initSlider() {
  const track = document.getElementById("hero-track");
  const dotsWrap = document.getElementById("hero-dots");
  const totalSlides = track.children.length;

  dotsWrap.innerHTML = "";
  for (let i = 0; i < totalSlides; i++) {
    const dot = document.createElement("button");
    dot.type = "button";
    dot.className = "slider-dot" + (i === 0 ? " active" : "");
    dot.setAttribute("aria-label", `${i + 1}번 슬라이드 보기`);
    dot.addEventListener("click", () => {
      goToSlide(i);
      resetSlideTimer();
    });
    dotsWrap.appendChild(dot);
  }

  document.getElementById("hero-prev").addEventListener("click", () => {
    goToSlide((state.currentSlide - 1 + totalSlides) % totalSlides);
    resetSlideTimer();
  });

  document.getElementById("hero-next").addEventListener("click", () => {
    goToSlide((state.currentSlide + 1) % totalSlides);
    resetSlideTimer();
  });

  resetSlideTimer();
}

function goToSlide(index) {
  const track = document.getElementById("hero-track");
  const dots = document.querySelectorAll(".slider-dot");
  state.currentSlide = index;
  track.style.transform = `translateX(-${index * 100}%)`;
  dots.forEach((dot, i) => {
    dot.classList.toggle("active", i === index);
  });
}

function resetSlideTimer() {
  if (slideTimer) clearInterval(slideTimer);
  slideTimer = setInterval(() => {
    const totalSlides = document.getElementById("hero-track").children.length;
    goToSlide((state.currentSlide + 1) % totalSlides);
  }, 6000);
}

/* =========================================================
 * 4. 헤더 인증 영역 · 회원 등급 섹션 렌더링
 * ========================================================= */
function renderAuthArea() {
  const authArea = document.getElementById("auth-area");
  const user = getCurrentUser();

  if (!user) {
    authArea.innerHTML = `
      <button type="button" class="btn btn-outline" id="open-login-btn">로그인</button>
      <button type="button" class="btn btn-black" id="open-signup-btn">회원가입</button>
    `;
    document.getElementById("open-login-btn").addEventListener("click", () => openAuthModal("login"));
    document.getElementById("open-signup-btn").addEventListener("click", () => openAuthModal("signup"));
  } else {
    const grade = getUserGrade(user.totalSpent);
    authArea.innerHTML = `
      <button type="button" class="btn btn-outline" id="open-mypage-btn">${escapeHtml(user.name)}님 (${escapeHtml(grade.name)})</button>
      <button type="button" class="btn btn-black" id="logout-btn">로그아웃</button>
    `;
    document.getElementById("open-mypage-btn").addEventListener("click", openMyPageModal);
    document.getElementById("logout-btn").addEventListener("click", () => {
      state.currentUserId = null;
      saveState();
      renderAuthArea();
      alert("로그아웃 되었습니다.");
    });
  }
}

function renderGradeCards() {
  const wrap = document.getElementById("grade-cards");
  wrap.innerHTML = MEMBERSHIP_GRADES.map((g) => `
    <article class="grade-card tier-${g.level}">
      <h3>${g.level}단계 · ${escapeHtml(g.name)}</h3>
      <p class="grade-rate">${escapeHtml(g.rateText)} 적립</p>
      <p class="grade-cond">누적 구매 ${formatPrice(g.minSpent)} 이상</p>
    </article>
  `).join("");
}

/* =========================================================
 * 5. 상품 분류 필터 · 검색 · 목록 · 상세
 * ========================================================= */
function renderCategoryFilters() {
  const categories = ["전체", ...new Set(state.products.map((p) => p.category))];
  const wrap = document.getElementById("category-filters");
  wrap.innerHTML = categories.map((cat) => `
    <button type="button" class="filter-btn ${state.selectedCategory === cat ? "active" : ""}" data-cat="${escapeHtml(cat)}">
      ${escapeHtml(cat)}
    </button>
  `).join("");

  wrap.querySelectorAll(".filter-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.selectedCategory = btn.dataset.cat;
      renderCategoryFilters();
      renderProducts();
    });
  });
}

function renderProducts() {
  const grid = document.getElementById("product-grid");
  const countEl = document.getElementById("product-count");
  const keyword = state.searchKeyword.trim().toLowerCase();

  const filtered = state.products.filter((item) => {
    const matchCat = state.selectedCategory === "전체" || item.category === state.selectedCategory;
    const matchKey = !keyword ||
      item.name.toLowerCase().includes(keyword) ||
      item.desc.toLowerCase().includes(keyword) ||
      item.category.toLowerCase().includes(keyword);
    return matchCat && matchKey;
  });

  countEl.textContent = `총 ${filtered.length}개의 메뉴가 준비되어 있습니다.`;

  if (filtered.length === 0) {
    grid.innerHTML = `<p class="empty-msg">검색 조건에 맞는 메뉴가 없습니다.</p>`;
    return;
  }

  grid.innerHTML = filtered.map((item) => `
    <article class="product-card">
      <div class="product-thumb" data-detail-id="${item.id}">
        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}">
      </div>
      <div class="product-body">
        <span class="product-cat">${escapeHtml(item.category)}</span>
        <h2 class="product-name" data-detail-id="${item.id}">${escapeHtml(item.name)}</h2>
        <div class="product-price-row">
          <span class="product-price">${formatPrice(item.price)}</span>
          <span class="product-stock">재고 ${item.stock}개</span>
        </div>
        <div class="product-actions">
          <button type="button" class="btn btn-outline" data-detail-id="${item.id}">상세 보기</button>
          <button type="button" class="btn btn-yellow" data-add-id="${item.id}" ${item.stock <= 0 ? "disabled" : ""}>
            ${item.stock <= 0 ? "품절" : "담기"}
          </button>
        </div>
      </div>
    </article>
  `).join("");

  grid.querySelectorAll("[data-detail-id]").forEach((el) => {
    el.addEventListener("click", () => openProductDetail(Number(el.dataset.detailId)));
  });

  grid.querySelectorAll("[data-add-id]").forEach((btn) => {
    btn.addEventListener("click", () => addToCart(Number(btn.dataset.addId), 1));
  });
}

function openProductDetail(productId) {
  const item = state.products.find((p) => p.id === productId);
  if (!item) return;

  const user = getCurrentUser();
  const grade = user ? getUserGrade(user.totalSpent) : MEMBERSHIP_GRADES[0];
  let qty = 1;

  const content = document.getElementById("detail-content");
  const renderDetail = () => {
    const expectedPoint = Math.floor(item.price * qty * grade.rate);
    content.innerHTML = `
      <div class="detail-box">
        <img src="${escapeHtml(item.image)}" alt="${escapeHtml(item.name)}" class="detail-img">
        <span class="product-cat">${escapeHtml(item.category)}</span>
        <h3 style="margin:0;">${escapeHtml(item.name)}</h3>
        <p style="margin:0; color:#555; font-size:14px;">${escapeHtml(item.desc)}</p>
        <div class="summary-row">
          <span>가격</span>
          <strong>${formatPrice(item.price)}</strong>
        </div>
        <div class="summary-row sub">
          <span>적립 예정 (${escapeHtml(grade.name)} ${escapeHtml(grade.rateText)})</span>
          <span>${formatPoint(expectedPoint)}</span>
        </div>
        <div class="detail-qty-row">
          <span>수량 (재고 ${item.stock}개)</span>
          <div class="qty-control">
            <button type="button" id="detail-minus">-</button>
            <span>${qty}</span>
            <button type="button" id="detail-plus">+</button>
          </div>
        </div>
        <button type="button" id="detail-add-cart" class="btn btn-yellow btn-full" ${item.stock <= 0 ? "disabled" : ""}>
          ${item.stock <= 0 ? "품절된 상품입니다" : `${formatPrice(item.price * qty)} 장바구니 담기`}
        </button>
      </div>
    `;

    document.getElementById("detail-minus").addEventListener("click", () => {
      if (qty > 1) {
        qty--;
        renderDetail();
      }
    });
    document.getElementById("detail-plus").addEventListener("click", () => {
      if (qty < item.stock) {
        qty++;
        renderDetail();
      }
    });
    document.getElementById("detail-add-cart").addEventListener("click", () => {
      addToCart(item.id, qty);
      closeAllModals();
    });
  };

  renderDetail();
  openModal("product-modal");
}

/* =========================================================
 * 6. 장바구니 (수량 변경 · 삭제 · 합계)
 * ========================================================= */
function updateCartBadge() {
  const totalCount = state.cart.reduce((sum, c) => sum + c.qty, 0);
  document.getElementById("cart-count").textContent = totalCount;
}

function addToCart(productId, qty) {
  const product = state.products.find((p) => p.id === productId);
  if (!product || product.stock <= 0) return;

  const existing = state.cart.find((c) => c.productId === productId);
  if (existing) {
    if (existing.qty + qty > product.stock) {
      alert(`재고가 부족합니다. (최대 ${product.stock}개)`);
      return;
    }
    existing.qty += qty;
  } else {
    state.cart.push({ productId, qty: Math.min(qty, product.stock) });
  }

  saveState();
  updateCartBadge();
  alert(`'${product.name}'을(를) 장바구니에 담았습니다.`);
}

function renderCartModal() {
  const listEl = document.getElementById("cart-items");
  const totalEl = document.getElementById("cart-total");
  const pointEl = document.getElementById("cart-expected-point");
  const checkoutBtn = document.getElementById("open-checkout-btn");

  if (state.cart.length === 0) {
    listEl.innerHTML = `<p class="empty-msg">장바구니가 비어 있습니다. 맛있는 메뉴를 담아보세요!</p>`;
    totalEl.textContent = "0원";
    pointEl.textContent = "0P";
    checkoutBtn.disabled = true;
    return;
  }

  checkoutBtn.disabled = false;
  let totalPrice = 0;

  listEl.innerHTML = state.cart.map((entry) => {
    const product = state.products.find((p) => p.id === entry.productId);
    if (!product) return "";
    const sub = product.price * entry.qty;
    totalPrice += sub;

    return `
      <div class="cart-item">
        <div class="cart-item-info">
          <strong>${escapeHtml(product.name)}</strong>
          <small>${formatPrice(product.price)} × ${entry.qty} = ${formatPrice(sub)}</small>
        </div>
        <div class="qty-control">
          <button type="button" data-cart-dec="${product.id}">-</button>
          <span>${entry.qty}</span>
          <button type="button" data-cart-inc="${product.id}">+</button>
        </div>
        <button type="button" class="btn btn-outline" data-cart-del="${product.id}">삭제</button>
      </div>
    `;
  }).join("");

  const user = getCurrentUser();
  const grade = user ? getUserGrade(user.totalSpent) : MEMBERSHIP_GRADES[0];
  totalEl.textContent = formatPrice(totalPrice);
  pointEl.textContent = `${formatPoint(Math.floor(totalPrice * grade.rate))} (${grade.name} ${grade.rateText})`;

  listEl.querySelectorAll("[data-cart-dec]").forEach((btn) => {
    btn.addEventListener("click", () => changeCartQty(Number(btn.dataset.cartDec), -1));
  });
  listEl.querySelectorAll("[data-cart-inc]").forEach((btn) => {
    btn.addEventListener("click", () => changeCartQty(Number(btn.dataset.cartInc), 1));
  });
  listEl.querySelectorAll("[data-cart-del]").forEach((btn) => {
    btn.addEventListener("click", () => removeCartItem(Number(btn.dataset.cartDel)));
  });
}

function changeCartQty(productId, delta) {
  const entry = state.cart.find((c) => c.productId === productId);
  const product = state.products.find((p) => p.id === productId);
  if (!entry || !product) return;

  const nextQty = entry.qty + delta;
  if (nextQty <= 0) {
    removeCartItem(productId);
    return;
  }
  if (nextQty > product.stock) {
    alert(`재고는 최대 ${product.stock}개입니다.`);
    return;
  }
  entry.qty = nextQty;
  saveState();
  updateCartBadge();
  renderCartModal();
}

function removeCartItem(productId) {
  state.cart = state.cart.filter((c) => c.productId !== productId);
  saveState();
  updateCartBadge();
  renderCartModal();
}

/* =========================================================
 * 7. 체험 결제 & 포인트 적립 · 등급 갱신
 * ========================================================= */
function openCheckoutModal() {
  const user = getCurrentUser();
  if (!user) {
    alert("체험 결제를 진행하려면 먼저 로그인해 주세요.");
    openAuthModal("login");
    return;
  }
  if (state.cart.length === 0) return;

  const summaryEl = document.getElementById("checkout-summary");
  let totalPrice = 0;
  const lines = state.cart.map((entry) => {
    const product = state.products.find((p) => p.id === entry.productId);
    if (!product) return "";
    const sub = product.price * entry.qty;
    totalPrice += sub;
    return `<div>${escapeHtml(product.name)} (${entry.qty}개) - <strong>${formatPrice(sub)}</strong></div>`;
  });
  summaryEl.innerHTML = lines.join("");

  document.getElementById("order-receiver").value = user.name;
  document.getElementById("order-address").value = "";
  document.getElementById("available-point-text").textContent = `보유 ${formatPoint(user.points)}`;
  const pointInput = document.getElementById("use-point-input");
  pointInput.value = 0;
  pointInput.max = Math.min(user.points, totalPrice);

  const updateFinalAmount = () => {
    let useP = Math.max(0, Math.floor(Number(pointInput.value) || 0));
    const maxUsable = Math.min(user.points, totalPrice);
    if (useP > maxUsable) {
      useP = maxUsable;
      pointInput.value = useP;
    }
    const finalPay = totalPrice - useP;
    const grade = getUserGrade(user.totalSpent);
    const earned = Math.floor(finalPay * grade.rate);
    document.getElementById("final-pay-amount").textContent = formatPrice(finalPay);
    document.getElementById("checkout-expected-point").textContent = `${formatPoint(earned)} (${grade.rateText})`;
  };

  pointInput.oninput = updateFinalAmount;
  updateFinalAmount();
  openModal("checkout-modal");
}

function handleCheckoutSubmit(e) {
  e.preventDefault();
  const user = getCurrentUser();
  if (!user || state.cart.length === 0) return;

  const receiver = document.getElementById("order-receiver").value.trim();
  const address = document.getElementById("order-address").value.trim();
  let totalPrice = 0;
  const orderItems = [];

  for (const entry of state.cart) {
    const product = state.products.find((p) => p.id === entry.productId);
    if (!product || entry.qty > product.stock) {
      alert(`'${product ? product.name : "상품"}'의 재고가 부족합니다.`);
      return;
    }
    totalPrice += product.price * entry.qty;
    orderItems.push({
      id: product.id,
      name: product.name,
      price: product.price,
      qty: entry.qty
    });
  }

  const usePoints = Math.min(
    Math.max(0, Math.floor(Number(document.getElementById("use-point-input").value) || 0)),
    user.points,
    totalPrice
  );
  const finalPay = totalPrice - usePoints;
  const currentGrade = getUserGrade(user.totalSpent);
  const earnedPoints = Math.floor(finalPay * currentGrade.rate);

  // 재고 차감
  orderItems.forEach((oi) => {
    const prod = state.products.find((p) => p.id === oi.id);
    if (prod) prod.stock -= oi.qty;
  });

  // 회원 포인트 · 누적 구매액 · 주문 내역 반영
  user.points = user.points - usePoints + earnedPoints;
  user.totalSpent += finalPay;
  const newGrade = getUserGrade(user.totalSpent);

  user.orders.unshift({
    orderNo: "BM-" + Date.now().toString().slice(-6),
    date: new Date().toLocaleString("ko-KR"),
    receiver,
    address,
    items: orderItems,
    totalPrice,
    usedPoints: usePoints,
    finalPay,
    earnedPoints
  });

  state.cart = [];
  saveState();
  updateCartBadge();
  renderProducts();
  renderAuthArea();

  let msg = `체험 결제가 완료되었습니다!\n결제 금액: ${formatPrice(finalPay)}\n적립 포인트: ${formatPoint(earnedPoints)}`;
  if (newGrade.level > currentGrade.level) {
    msg += `\n축하합니다! '${newGrade.name}' 등급으로 승급되었습니다!`;
  }
  alert(msg);
  openMyPageModal();
}

/* =========================================================
 * 8. 회원가입 · 로그인 · 마이페이지
 * ========================================================= */
function openAuthModal(mode) {
  const isLogin = mode === "login";
  document.getElementById("auth-title").textContent = isLogin ? "로그인" : "회원가입";
  document.getElementById("tab-login").classList.toggle("active", isLogin);
  document.getElementById("tab-signup").classList.toggle("active", !isLogin);
  document.getElementById("login-form").classList.toggle("hidden", !isLogin);
  document.getElementById("signup-form").classList.toggle("hidden", isLogin);
  openModal("auth-modal");
}

function handleSignup(e) {
  e.preventDefault();
  const name = document.getElementById("signup-name").value.trim();
  const id = document.getElementById("signup-id").value.trim();
  const pw = document.getElementById("signup-pw").value.trim();

  if (id.length < 4 || pw.length < 4) {
    alert("아이디와 비밀번호는 4자 이상 입력해 주세요.");
    return;
  }
  if (state.users.some((u) => u.id === id)) {
    alert("이미 사용 중인 아이디입니다.");
    return;
  }

  const newUser = {
    id,
    pw,
    name,
    points: SIGNUP_BONUS_POINT,
    totalSpent: 0,
    orders: []
  };

  state.users.push(newUser);
  state.currentUserId = newUser.id;
  saveState();
  renderAuthArea();
  e.target.reset();
  closeAllModals();
  alert(`${name}님, 가입을 환영합니다! 신규 가입 축하금 ${formatPoint(SIGNUP_BONUS_POINT)}가 적립되었습니다.`);
}

function handleLogin(e) {
  e.preventDefault();
  const id = document.getElementById("login-id").value.trim();
  const pw = document.getElementById("login-pw").value.trim();

  const user = state.users.find((u) => u.id === id && u.pw === pw);
  if (!user) {
    alert("아이디 또는 비밀번호가 일치하지 않습니다.");
    return;
  }

  state.currentUserId = user.id;
  saveState();
  renderAuthArea();
  e.target.reset();
  closeAllModals();
  alert(`${user.name}님, 반갑습니다!`);
}

function openMyPageModal() {
  const user = getCurrentUser();
  if (!user) {
    openAuthModal("login");
    return;
  }

  const grade = getUserGrade(user.totalSpent);
  const nextGrade = MEMBERSHIP_GRADES.find((g) => g.level === grade.level + 1);
  const nextInfo = nextGrade
    ? `다음 등급(${escapeHtml(nextGrade.name)})까지 ${formatPrice(Math.max(0, nextGrade.minSpent - user.totalSpent))} 남음`
    : "최고 등급 달성!";

  document.getElementById("mypage-info").innerHTML = `
    <strong>${escapeHtml(user.name)}</strong>님 (${escapeHtml(user.id)}) · <span style="color:var(--red); font-weight:700;">${escapeHtml(grade.name)} (${escapeHtml(grade.rateText)} 적립)</span>
    <p style="margin:4px 0 0; font-size:12px; color:#555;">${nextInfo}</p>
    <div class="mypage-grid">
      <div class="stat-box">
        <small>보유 포인트</small>
        <strong>${formatPoint(user.points)}</strong>
      </div>
      <div class="stat-box">
        <small>누적 구매 금액</small>
        <strong>${formatPrice(user.totalSpent)}</strong>
      </div>
    </div>
  `;

  const ordersEl = document.getElementById("mypage-orders");
  if (user.orders.length === 0) {
    ordersEl.innerHTML = `<p class="empty-msg">아직 주문 내역이 없습니다.</p>`;
  } else {
    ordersEl.innerHTML = user.orders.map((ord) => `
      <div class="order-card">
        <div class="order-card-head">
          <span>주문번호 ${escapeHtml(ord.orderNo)}</span>
          <span>${escapeHtml(ord.date)}</span>
        </div>
        <div>${ord.items.map((i) => `${escapeHtml(i.name)} × ${i.qty}`).join(", ")}</div>
        <div style="color:#666; margin-top:4px;">배송지: ${escapeHtml(ord.receiver)} / ${escapeHtml(ord.address)}</div>
        <div style="margin-top:6px;">
          결제 <strong>${formatPrice(ord.finalPay)}</strong>
          (사용 ${formatPoint(ord.usedPoints)} · 적립 <strong style="color:var(--blue);">${formatPoint(ord.earnedPoints)}</strong>)
        </div>
      </div>
    `).join("");
  }

  openModal("mypage-modal");
}

/* =========================================================
 * 9. 모달 제어 및 앱 초기화
 * ========================================================= */
function openModal(id) {
  closeAllModals();
  document.getElementById("modal-overlay").classList.remove("hidden");
  document.getElementById(id).classList.remove("hidden");
}

function closeAllModals() {
  document.getElementById("modal-overlay").classList.add("hidden");
  document.querySelectorAll(".modal").forEach((m) => m.classList.add("hidden"));
}

document.addEventListener("DOMContentLoaded", () => {
  initSlider();
  renderAuthArea();
  renderGradeCards();
  renderCategoryFilters();
  renderProducts();
  updateCartBadge();

  document.getElementById("search-input").addEventListener("input", (e) => {
    state.searchKeyword = e.target.value;
    renderProducts();
  });

  document.getElementById("cart-btn").addEventListener("click", () => {
    renderCartModal();
    openModal("cart-modal");
  });

  document.getElementById("open-checkout-btn").addEventListener("click", openCheckoutModal);
  document.getElementById("tab-login").addEventListener("click", () => openAuthModal("login"));
  document.getElementById("tab-signup").addEventListener("click", () => openAuthModal("signup"));
  document.getElementById("login-form").addEventListener("submit", handleLogin);
  document.getElementById("signup-form").addEventListener("submit", handleSignup);
  document.getElementById("checkout-form").addEventListener("submit", handleCheckoutSubmit);

  document.getElementById("modal-overlay").addEventListener("click", closeAllModals);
  document.querySelectorAll("[data-close-modal]").forEach((btn) => {
    btn.addEventListener("click", closeAllModals);
  });
});
