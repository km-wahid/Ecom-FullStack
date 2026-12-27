import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { usePathname } from "@/routing/navigation";
import { ProgressBar } from "@/components/ui/loading";
import type { Customer } from "@/lib/api/contracts";
import { mapCart, type ShoppingCart as Cart } from "./cart.mapping";
import type { Product } from "../catalog/catalog.types";
import {
  api,
  ApiError,
  errorMessage,
  onSessionExpired,
} from "@/lib/api/client";
import { mapProduct } from "../catalog/catalog.mapping";
import { shoppingStore as store } from "./shopping.store";
import { clearCheckoutDraft } from "../checkout/checkout.store";
import { resolveSavedProducts } from "./saved-products.queries";
import { track } from "@/lib/analytics/track";

type ShoppingContext = {
  cart: Cart | null;
  lines: Cart["items"];
  catalog: Product[];
  wishlist: string[];
  wishlistReady: boolean;
  recent: string[];
  user: Customer | null;
  ready: boolean;
  pending: boolean;
  quantityUpdate: { lineId: string; quantity: number } | null;
  error: string;
  notice: string;
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  add: (
    productId: string,
    variantId: string,
    quantity?: number,
  ) => Promise<void>;
  setQuantity: (
    productId: string,
    variantId: string,
    quantity: number | ((current: number) => number),
  ) => Promise<void>;
  remove: (productId: string, variantId: string) => Promise<void>;
  clearCart: () => Promise<void>;
  toggleWishlist: (id: string, product?: Product) => Promise<void>;
  clearWishlist: () => Promise<void>;
  recordView: (id: string) => void;
  clearRecent: () => void;
  refresh: (options?: { force?: boolean }) => Promise<void>;
  logout: () => Promise<void>;
};
const Context = createContext<ShoppingContext | null>(null);
export function ShoppingProvider({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const snapshot = useSyncExternalStore(
    store.subscribe,
    store.getSnapshot,
    store.getServerSnapshot,
  );
  const [cart, setCart] = useState<Cart | null>(null),
    [user, setUser] = useState<Customer | null>(null);
  const [ready, setReady] = useState(false),
    [pending, setPending] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState("");
  const [cartOpen, setCartOpen] = useState(false),
    [savedProducts, setSavedProducts] = useState<Product[]>([]),
    [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [customerWishlist, setCustomerWishlist] = useState<string[]>([]);
  const [wishlistKey, setWishlistKey] = useState("");
  const [resolutionVersion, setResolutionVersion] = useState(0);
  const busy = useRef(false),
    generation = useRef(0);
  const [quantityUpdate, setQuantityUpdate] =
    useState<ShoppingContext["quantityUpdate"]>(null);
  const queuedQuantity = useRef<ShoppingContext["quantityUpdate"]>(null);
  const activeRefresh = useRef<{
    version: number;
    promise: Promise<void>;
    controller: AbortController;
  } | null>(null);
  useEffect(
    () =>
      onSessionExpired(() => {
        if (!user) return;
        generation.current++;
        setUser(null);
        setCustomerWishlist([]);
        setSavedProducts([]);
        setCart(null);
        clearCheckoutDraft();
      }),
    [user],
  );
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(""), 5000);
    return () => clearTimeout(timer);
  }, [notice]);
  const refresh = useCallback((options?: { force?: boolean }) => {
    if (busy.current) return Promise.resolve();
    if (
      !options?.force &&
      activeRefresh.current?.version === generation.current
    )
      return activeRefresh.current.promise;
    activeRefresh.current?.controller.abort();
    const controller = new AbortController();
    const version = ++generation.current;
    const promise = Promise.all([
      api("get_account_profile", { signal: controller.signal }).catch((e) => {
        if (e instanceof ApiError && e.status === 401) return null;
        throw e;
      }),
      api("get_cart", { signal: controller.signal }),
    ])
      .then(async ([profile, bag]) => {
        if (version !== generation.current) return;
        setError("");
        try {
          if (localStorage.getItem("chinashop-shopping-v1")) {
            setNotice(
              "Some previously saved items are no longer available. You can add products from the current catalog.",
            );
            localStorage.removeItem("chinashop-shopping-v1");
          }
        } catch {}
        const nextUser = profile?.data.user ?? null;
        setUser(nextUser);
        setCart(mapCart(bag.data.cart));
        if (nextUser) {
          const local = store.getSnapshot().value.wishlist;
          const response = local.length
            ? await api("post_wishlist_merge", {
                body: { productIds: local.map(Number) },
              })
            : await api("get_wishlist", { signal: controller.signal });
          if (version !== generation.current) return;
          setSavedProducts(response.data.products.map(mapProduct));
          setCustomerWishlist(response.data.products.map((p) => String(p.id)));
          setWishlistKey(`customer:${nextUser.id}`);
          if (local.length)
            store.update((current) => ({
              ...current,
              wishlist: current.wishlist.filter((id) => !local.includes(id)),
            }));
        } else {
          setCustomerWishlist([]);
        }
        setResolutionVersion((version) => version + 1);
      })
      .catch((e) => {
        if (version === generation.current) setError(errorMessage(e));
      })
      .finally(() => {
        if (version === generation.current) setReady(true);
        if (activeRefresh.current?.version === version)
          activeRefresh.current = null;
      });
    activeRefresh.current = { version, promise, controller };
    return promise;
  }, []);
  const cancelRefresh = useCallback(() => {
    generation.current++;
    activeRefresh.current?.controller.abort();
  }, []);
  useEffect(() => {
    if (!snapshot.ready) return;
    void refresh();
    return cancelRefresh;
  }, [refresh, snapshot.ready, cancelRefresh]);
  const wishlist = user ? customerWishlist : snapshot.value.wishlist;
  useEffect(() => {
    if (!snapshot.ready || !ready || user || pathname !== "/wishlist") return;
    let active = true;
    resolveSavedProducts("wishlist", snapshot.value.wishlist)
      .then((products) => {
        if (active) {
          setSavedProducts(products.map(mapProduct));
          setWishlistKey(`guest:${snapshot.value.wishlist.join(",")}`);
        }
      })
      .catch((e) => {
        if (active) setError(errorMessage(e));
      });
    return () => {
      active = false;
    };
  }, [
    snapshot.ready,
    snapshot.value.wishlist,
    user,
    ready,
    resolutionVersion,
    pathname,
  ]);
  useEffect(() => {
    if (
      !snapshot.ready ||
      !ready ||
      (pathname !== "/" && !pathname.startsWith("/products/"))
    )
      return;
    let active = true;
    resolveSavedProducts("recent", snapshot.value.recent)
      .then((products) => {
        if (active) setRecentProducts(products.map(mapProduct));
      })
      .catch((e) => {
        if (active) setError(errorMessage(e));
      });
    return () => {
      active = false;
    };
  }, [
    snapshot.ready,
    snapshot.value.recent,
    ready,
    resolutionVersion,
    pathname,
  ]);
  async function perform(action: () => Promise<void>) {
    if (busy.current || !ready) return;
    busy.current = true;
    generation.current++;
    setPending(true);
    setError("");
    try {
      await action();
    } catch (e) {
      setError(errorMessage(e));
      if (e instanceof ApiError && e.status === 401) {
        setUser(null);
        setSavedProducts([]);
        setCustomerWishlist([]);
        setCart(null);
      }
    } finally {
      busy.current = false;
      setPending(false);
    }
  }
  async function add(_productId: string, variantId: string, quantity = 1) {
    await perform(async () => {
      const r = await api("post_cart_items", {
        body: { variantId: Number(variantId), quantity },
      });
      setCart(mapCart(r.data.cart));
      const updated = r.data.cart.items.find(
        (l) => String(l.variantId) === variantId,
      );
      const before =
        cart?.items.find((l) => String(l.variantId) === variantId)?.quantity ??
        0;
      if (updated && updated.quantity > before)
        track({
          name: "add_to_cart",
          items: [
            {
              id: String(updated.productId),
              name: updated.productName,
              pricePoisha: Number(updated.unitPrice),
              quantity: updated.quantity - before,
            },
          ],
        });
      setNotice("Item added to your bag.");
      setCartOpen(true);
    });
  }
  async function setQuantity(
    productId: string,
    variantId: string,
    quantity: number | ((current: number) => number),
  ) {
    const line = cart?.items.find(
      (l) =>
        String(l.productId) === productId && String(l.variantId) === variantId,
    );
    const queued = queuedQuantity.current;
    if (!line || !ready || (busy.current && queued?.lineId !== line.id)) return;
    const current = queued?.quantity ?? line.quantity;
    const requested =
      typeof quantity === "function" ? quantity(current) : quantity;
    const minimum = Math.max(1, line.minQuantity);
    const maximum = Math.min(
      line.availableQuantity,
      line.maxQuantity ?? line.availableQuantity,
    );
    if (
      !Number.isSafeInteger(requested) ||
      requested < minimum ||
      requested > maximum ||
      requested === current
    )
      return;
    const next = { lineId: line.id, quantity: requested };
    queuedQuantity.current = next;
    setQuantityUpdate(next);
    if (queued) return;

    await perform(async () => {
      let previous = line.quantity;
      try {
        while (
          queuedQuantity.current &&
          queuedQuantity.current.quantity !== previous
        ) {
          const target = queuedQuantity.current.quantity;
          const response = await api("patch_cart_items_id", {
            params: { id: line.id },
            body: { quantity: target },
          });
          setCart(mapCart(response.data.cart));
          const updated = response.data.cart.items.find(
            (l) => String(l.id) === line.id,
          );
          if (!updated) break;
          if (updated.quantity !== previous)
            track({
              name:
                updated.quantity > previous
                  ? "add_to_cart"
                  : "remove_from_cart",
              items: [
                {
                  id: String(line.productId),
                  name: line.productName,
                  pricePoisha: Number(updated.unitPrice),
                  quantity: Math.abs(updated.quantity - previous),
                },
              ],
            });
          previous = updated.quantity;
          if (queuedQuantity.current.quantity === target) break;
        }
      } finally {
        queuedQuantity.current = null;
        setQuantityUpdate(null);
      }
    });
  }
  async function remove(productId: string, variantId: string) {
    const line = cart?.items.find(
      (l) =>
        String(l.productId) === productId && String(l.variantId) === variantId,
    );
    if (!line) return;
    await perform(async () => {
      await api("delete_cart_items_id", { params: { id: line.id } });
      setCart(mapCart((await api("get_cart")).data.cart));
      track({
        name: "remove_from_cart",
        items: [
          {
            id: String(line.productId),
            name: line.productName,
            pricePoisha: Number(line.unitPrice),
            quantity: line.quantity,
          },
        ],
      });
      setNotice("Item removed from your bag.");
    });
  }
  async function toggleWishlist(id: string, product?: Product) {
    await perform(async () => {
      if (!user) {
        const currentWishlist = store.getSnapshot().value.wishlist;
        const added = !currentWishlist.includes(id);
        if (added && currentWishlist.length >= 100)
          throw new ApiError(
            422,
            "Your wishlist is full. Remove an item before saving another.",
          );
        store.update((s) => ({
          ...s,
          wishlist: s.wishlist.includes(id)
            ? s.wishlist.filter((v) => v !== id)
            : [...s.wishlist, id],
        }));
        if (added && product)
          track({
            name: "add_to_wishlist",
            items: [
              {
                id,
                name: product.name,
                pricePoisha: product.variants[0]?.price ?? 0,
                quantity: 1,
              },
            ],
          });
        return;
      }
      if (customerWishlist.includes(id))
        await api("delete_wishlist_items_id", { params: { id } });
      else
        await api("post_wishlist_items", { body: { productId: Number(id) } });
      const r = await api("get_wishlist");
      if (
        !customerWishlist.includes(id) &&
        r.data.products.some((p) => String(p.id) === id) &&
        product
      )
        track({
          name: "add_to_wishlist",
          items: [
            {
              id,
              name: product.name,
              pricePoisha: product.variants[0]?.price ?? 0,
              quantity: 1,
            },
          ],
        });
      setSavedProducts(r.data.products.map(mapProduct));
      setCustomerWishlist(r.data.products.map((p) => String(p.id)));
    });
  }
  const recordView = useCallback((id: string) => {
    if (!/^[1-9]\d*$/.test(id)) return;
    store.update((s) =>
      s.recent[0] === id
        ? s
        : {
            ...s,
            recent: [id, ...s.recent.filter((v) => v !== id)].slice(0, 8),
          },
    );
  }, []);
  const catalog = [
    ...new Map(
      [...savedProducts, ...recentProducts].map((p) => [p.id, p]),
    ).values(),
  ];
  return (
    <Context.Provider
      value={{
        cart,
        lines: cart?.items ?? [],
        catalog,
        wishlist,
        wishlistReady:
          wishlistKey ===
          (user ? `customer:${user.id}` : `guest:${wishlist.join(",")}`),
        recent: snapshot.value.recent,
        user,
        ready: ready && snapshot.ready,
        pending,
        quantityUpdate,
        error,
        notice,
        cartOpen,
        setCartOpen,
        add,
        setQuantity,
        remove,
        toggleWishlist,
        recordView,
        refresh,
        clearCart: () =>
          perform(async () => {
            await api("delete_cart");
            setCart(mapCart((await api("get_cart")).data.cart));
            if (cart?.items.length)
              track({
                name: "remove_from_cart",
                items: cart.items.map((l) => ({
                  id: String(l.productId),
                  name: l.productName,
                  pricePoisha: Number(l.unitPrice),
                  quantity: l.quantity,
                })),
              });
          }),
        clearWishlist: () =>
          perform(async () => {
            if (user) {
              await api("delete_wishlist");
              setCustomerWishlist([]);
              setSavedProducts([]);
            } else store.update((s) => ({ ...s, wishlist: [] }));
          }),
        clearRecent: () => store.update((s) => ({ ...s, recent: [] })),
        logout: async () => {
          await perform(async () => {
            await api("delete_auth_session");
            ++generation.current;
            setUser(null);
            setCustomerWishlist([]);
            setSavedProducts([]);
            setCart(null);
            clearCheckoutDraft();
          });
          await refresh();
        },
      }}
    >
      {pending && <ProgressBar label="Updating shopping items…" fixed />}
      {children}
      {error && (
        <div className="service-error" role="alert">
          {error}{" "}
          <button className="text-button" onClick={() => void refresh()}>
            Retry connection
          </button>
        </div>
      )}
      <div className="toast" role="status" aria-live="polite">
        {notice ||
          (!snapshot.storageAvailable
            ? "Browser storage is unavailable. Guest favourites and history last only for this visit."
            : "")}
      </div>
    </Context.Provider>
  );
}
export function useShopping() {
  const context = useContext(Context);
  if (!context) throw new Error("Shopping controls require ShoppingProvider.");
  return context;
}
