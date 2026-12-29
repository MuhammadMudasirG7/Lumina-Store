"use client";

import {
  createContext,
  useContext,
  useState,
  useEffect,
  useCallback,
} from "react";
import { useRouter } from "next/navigation";
import { PRODUCTS, INITIAL_ORDERS } from "@/data/products";
import ToastNotification from "@/components/ToastNotification";

const StoreContext = createContext(null);

const CURRENCY_CONFIG = {
  USD: { code: "USD", symbol: "$", rate: 1, decimals: 2 },
  PKR: { code: "PKR", symbol: "Rs ", rate: 278, decimals: 0 },
  EUR: { code: "EUR", symbol: "€", rate: 0.92, decimals: 2 },
};

function getCurrencyMeta(currencyString) {
  const str = String(currencyString || "USD").toUpperCase();
  if (str.startsWith("PKR") || str.includes("PAKISTANI")) {
    return CURRENCY_CONFIG.PKR;
  }
  if (str.startsWith("EUR") || str.includes("EURO")) {
    return CURRENCY_CONFIG.EUR;
  }
  return CURRENCY_CONFIG.USD;
}

export function StoreProvider({ children }) {
  const router = useRouter();

  const [products, setProducts] = useState(PRODUCTS);
  const [orders, setOrders] = useState(INITIAL_ORDERS);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [user, setUser] = useState(null);
  const [cart, setCart] = useState([]);
  const [wishlist, setWishlist] = useState([]);
  const [lastOrder, setLastOrder] = useState(INITIAL_ORDERS[0]);
  const [toast, setToast] = useState(null);

  const [storeSettings, setStoreSettings] = useState({
    storeName: "Lumina // Curated",
    supportEmail: "muhammadmudasirg7@gmail.com",
    currency: "USD ($) - United States Dollar",
    timezone: "PKT (+05:00) / UTC -05:00",
    description: "Curated apparel, accessories, and essentials.",
    autoTax: true,
    warehouse: "Warehouse 1 - New York, NY",
    taxRatePct: 8,
    intlShipping: true,
    freeShippingThreshold: 150,
    shippingFlatFee: 15,
    enableCards: true,
    enableApplePay: true,
    enablePayPal: true,
    enableCod: true,
  });

  const activeCurrency = getCurrencyMeta(storeSettings?.currency);

  const formatPrice = useCallback(
    (amountInUsd) => {
      const numeric = Number(amountInUsd ?? 0);
      const converted = numeric * activeCurrency.rate;
      if (activeCurrency.decimals === 0) {
        return `${activeCurrency.symbol}${Math.round(converted).toLocaleString(
          "en-US"
        )}`;
      }
      return `${activeCurrency.symbol}${converted.toLocaleString("en-US", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`;
    },
    [activeCurrency]
  );

  const showToast = useCallback((message, type = "success") => {
    setToast({ id: Date.now(), message, type });
  }, []);

  const syncUserCartFromDB = useCallback(async (email) => {
    if (!email) return;
    try {
      const res = await fetch(
        `/api/user/cart?email=${encodeURIComponent(email)}`,
        { cache: "no-store" }
      );
      const data = await res.json();
      if (data.success) {
        setCart(data.cart || []);
        setWishlist(data.wishlist || []);
      }
    } catch {}
  }, []);

  const persistUserCartToDB = useCallback(
    async (email, nextCart, nextWishlist) => {
      if (!email) return;
      try {
        await fetch("/api/user/cart", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            email,
            cart: nextCart,
            wishlist: nextWishlist,
          }),
        });
      } catch {}
    },
    []
  );

  const syncCatalogAndOrders = useCallback(async () => {
    try {
      const [prodRes, ordRes, setRes] = await Promise.all([
        fetch("/api/products", { cache: "no-store" }),
        fetch("/api/orders", { cache: "no-store" }),
        fetch("/api/admin/settings", { cache: "no-store" }),
      ]);

      const [prodData, ordData, setData] = await Promise.all([
        prodRes.json(),
        ordRes.json(),
        setRes.json(),
      ]);

      if (prodData.success && Array.isArray(prodData.products)) {
        setProducts(prodData.products);
      }
      if (ordData.success && Array.isArray(ordData.orders)) {
        setOrders(ordData.orders);
        if (ordData.orders.length > 0) {
          setLastOrder((prev) => {
            const match = ordData.orders.find((o) => o.id === prev?.id);
            return match || ordData.orders[0];
          });
        }
      }
      if (setData.success && setData.settings) {
        setStoreSettings((prev) => ({ ...prev, ...setData.settings }));
      }
    } catch {}
  }, []);

  useEffect(() => {
    const storedUser = localStorage.getItem("lumina_user");
    if (storedUser) {
      try {
        const parsedUser = JSON.parse(storedUser);
        setUser(parsedUser);
        setCart(parsedUser.cart || []);
        setWishlist(parsedUser.wishlist || []);
        syncUserCartFromDB(parsedUser.email);
      } catch {}
    }

    syncCatalogAndOrders();
    const interval = setInterval(syncCatalogAndOrders, 4000);
    return () => clearInterval(interval);
  }, [syncCatalogAndOrders, syncUserCartFromDB]);

  const loginUser = (userData) => {
    setUser(userData);
    if (Array.isArray(userData.cart)) setCart(userData.cart);
    if (Array.isArray(userData.wishlist)) setWishlist(userData.wishlist);
    localStorage.setItem("lumina_user", JSON.stringify(userData));
  };

  const logoutUser = () => {
    setUser(null);
    setCart([]);
    setWishlist([]);
    setIsCartOpen(false);
    localStorage.removeItem("lumina_user");
    showToast("Signed out successfully.", "success");
    router.push("/auth");
  };

  const addToCart = (
    product,
    quantity = 1,
    selectedColor = product.colors?.[0]?.name || "Default",
    selectedSize = product.sizes?.[0] || "One Size"
  ) => {
    if (!user) {
      router.push("/auth");
      return;
    }

    setCart((prev) => {
      const existingIndex = prev.findIndex(
        (item) =>
          (item.product.id || item.product._id) ===
            (product.id || product._id) &&
          item.selectedColor === selectedColor &&
          item.selectedSize === selectedSize
      );

      let updated;
      if (existingIndex > -1) {
        updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + quantity,
        };
      } else {
        updated = [...prev, { product, quantity, selectedColor, selectedSize }];
      }

      persistUserCartToDB(user.email, updated, wishlist);
      return updated;
    });

    showToast(`${product.name} added to cart!`, "success");
    setIsCartOpen(true);
  };

  const updateCartQty = (index, delta) => {
    if (!user) return;
    setCart((prev) => {
      const updated = prev
        .map((item, idx) =>
          idx === index ? { ...item, quantity: item.quantity + delta } : item
        )
        .filter((item) => item.quantity > 0);

      persistUserCartToDB(user.email, updated, wishlist);
      return updated;
    });
  };

  const removeFromCart = (index) => {
    if (!user) return;
    setCart((prev) => {
      const updated = prev.filter((_, idx) => idx !== index);
      persistUserCartToDB(user.email, updated, wishlist);
      return updated;
    });
    showToast("Item removed from cart.", "success");
  };

  const toggleWishlist = (productId) => {
    if (!user) {
      router.push("/auth");
      return;
    }

    setWishlist((prev) => {
      const exists = prev.includes(productId);
      const updated = exists
        ? prev.filter((id) => id !== productId)
        : [...prev, productId];

      persistUserCartToDB(user.email, cart, updated);
      showToast(
        exists ? "Removed from wishlist." : "Saved to wishlist!",
        "success"
      );
      return updated;
    });
  };

  const addProduct = async (newProduct) => {
    setProducts((prev) => [newProduct, ...prev]);
    try {
      const res = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newProduct),
      });
      if (res.ok) {
        await syncCatalogAndOrders();
        showToast(`${newProduct.name} published to store!`, "success");
      }
    } catch {}
  };

  const placeOrder = async (customerDetails) => {
    const subtotal = cart.reduce(
      (sum, item) => sum + Number(item.product.price ?? 0) * item.quantity,
      0
    );
    const freeThreshold = Number(storeSettings?.freeShippingThreshold ?? 150);
    const flatFee = Number(storeSettings?.shippingFlatFee ?? 15);
    const taxRate = storeSettings?.autoTax
      ? Number(storeSettings?.taxRatePct ?? 8) / 100
      : 0;

    const shipping = subtotal >= freeThreshold || subtotal === 0 ? 0 : flatFee;
    const tax = Number((subtotal * taxRate).toFixed(2));
    const total = Number((subtotal + shipping + tax).toFixed(2));

    const newOrder = {
      id: `LUM-${Math.floor(10000 + Math.random() * 90000)}`,
      customer: customerDetails.fullName || user?.name || "Customer",
      email: customerDetails.email || user?.email || "guest@lumina.com",
      phone: customerDetails.phone || "",
      deliveryNote: customerDetails.deliveryNote || "",
      date: new Date().toLocaleString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      }),
      status: "Order Placed",
      payment: customerDetails.paymentLabel || "Visa •••• 4242",
      address: customerDetails.address,
      total,
      items: cart.map((item) => ({
        productId: item.product.id || item.product._id,
        name: item.product.name,
        variant: `${item.selectedColor} • ${item.selectedSize}`,
        qty: item.quantity,
        price: Number(item.product.price ?? 0),
        image: item.product.image,
      })),
    };

    setOrders((prev) => [newOrder, ...prev]);
    setLastOrder(newOrder);
    setCart([]);

    if (user) {
      persistUserCartToDB(user.email, [], wishlist);
    }

    try {
      const res = await fetch("/api/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newOrder),
      });
      if (res.ok) await syncCatalogAndOrders();
    } catch {}

    showToast(`Order #${newOrder.id} placed successfully!`, "success");
    return newOrder;
  };

  const updateOrderStatus = async (orderId, status) => {
    setOrders((prev) =>
      prev.map((o) => (o.id === orderId ? { ...o, status } : o))
    );
    try {
      const res = await fetch("/api/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: orderId, status }),
      });
      if (res.ok) {
        await syncCatalogAndOrders();
        showToast(`Order #${orderId} updated to ${status}`, "success");
      }
    } catch {}
  };

  const userOrders = user
    ? orders.filter(
        (o) => o.email?.toLowerCase() === user.email?.toLowerCase()
      )
    : orders;

  const cartCount = cart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = cart.reduce(
    (sum, item) => sum + Number(item.product.price ?? 0) * item.quantity,
    0
  );

  return (
    <StoreContext.Provider
      value={{
        products,
        addProduct,
        cart,
        cartCount,
        cartSubtotal,
        isCartOpen,
        setIsCartOpen,
        addToCart,
        updateCartQty,
        removeFromCart,
        wishlist,
        toggleWishlist,
        searchQuery,
        setSearchQuery,
        orders,
        userOrders,
        lastOrder,
        placeOrder,
        updateOrderStatus,
        user,
        loginUser,
        logoutUser,
        storeSettings,
        setStoreSettings,
        currencyCode: activeCurrency.code,
        currencySymbol: activeCurrency.symbol,
        formatPrice,
        showToast,
      }}
    >
      {children}
      <ToastNotification
        show={Boolean(toast)}
        message={toast?.message}
        type={toast?.type}
        onClose={() => setToast(null)}
      />
    </StoreContext.Provider>
  );
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error("useStore must be used inside StoreProvider");
  }
  return ctx;
}