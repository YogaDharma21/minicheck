import {
  createContext,
  useContext,
  useEffect,
  useState,
  useMemo,
  useRef,
  useCallback,
  ReactNode,
} from "react";
import { ClerkProvider, useAuth } from "@clerk/clerk-react";
import { ConvexProviderWithClerk } from "convex/react-clerk";
import { ConvexReactClient } from "convex/react";
import { dark } from "@clerk/themes";
import { InMemoryConvexDB, Item, Routine } from "@/lib/db";

const clerkPublishableKey =
  import.meta.env.VITE_CLERK_PUBLISHABLE_KEY ||
  import.meta.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY ||
  "";

const convexUrl =
  import.meta.env.VITE_CONVEX_URL ||
  import.meta.env.NEXT_PUBLIC_CONVEX_URL ||
  "";

export const isOnlineBackendConfigured = Boolean(
  clerkPublishableKey &&
    typeof clerkPublishableKey === "string" &&
    clerkPublishableKey.startsWith("pk_") &&
    !clerkPublishableKey.includes("pk_test_placeholder") &&
    convexUrl &&
    typeof convexUrl === "string" &&
    convexUrl.startsWith("http") &&
    !convexUrl.includes("placeholder.convex.cloud")
);

export interface OfflineDataContextType {
  db: InMemoryConvexDB;
  userId: string;
  isOfflineMode: boolean;
  routines: Routine[];
  items: Item[];
  activeRoutine: string;
  setActiveRoutine: (routine: string) => void;
  refresh: () => void;
}

const OfflineDataContext = createContext<OfflineDataContextType | null>(null);

export function useOfflineData() {
  const ctx = useContext(OfflineDataContext);
  if (!ctx) {
    const fallbackDb = new InMemoryConvexDB("minicheck_desktop");
    return {
      db: fallbackDb,
      userId: "local_desktop_user",
      isOfflineMode: true,
      routines: [],
      items: [],
      activeRoutine: "Campus",
      setActiveRoutine: () => {},
      refresh: () => {},
    };
  }
  return ctx;
}

export function OfflineDataProvider({ children }: { children: ReactNode }) {
  const [db] = useState(() => new InMemoryConvexDB("minicheck_desktop"));
  const userId = "local_desktop_user";
  const [routines, setRoutines] = useState<Routine[]>([]);
  const [items, setItems] = useState<Item[]>([]);
  const [activeRoutine, setActiveRoutineState] = useState<string>("Campus");
  const activeRoutineRef = useRef<string>(activeRoutine);

  const setActiveRoutine = useCallback((routine: string) => {
    activeRoutineRef.current = routine;
    setActiveRoutineState(routine);
  }, []);

  const reloadData = useCallback(() => {
    void db.listRoutines(userId).then((rList) => {
      setRoutines(rList);
      let nextRoutine = activeRoutineRef.current;
      if (rList.length > 0) {
        const match = rList.find(
          (r) => r.name.toLowerCase() === nextRoutine.toLowerCase()
        );
        if (!match) {
          nextRoutine = rList[0].name;
          activeRoutineRef.current = nextRoutine;
          setActiveRoutineState(nextRoutine);
        } else if (match.name !== nextRoutine) {
          nextRoutine = match.name;
          activeRoutineRef.current = nextRoutine;
          setActiveRoutineState(nextRoutine);
        }
      } else {
        nextRoutine = "";
        activeRoutineRef.current = "";
        setActiveRoutineState("");
      }

      if (nextRoutine) {
        void db.listItems(userId, nextRoutine).then((iList) => {
          setItems(iList);
        });
      } else {
        setItems([]);
      }
    });
  }, [db]);

  useEffect(() => {
    reloadData();
    const unsub = db.subscribe(() => {
      reloadData();
    });
    return unsub;
  }, [db, reloadData]);

  useEffect(() => {
    if (activeRoutine) {
      void db.listItems(userId, activeRoutine).then((iList) => {
        setItems(iList);
      });
    } else {
      setItems([]);
    }
  }, [activeRoutine, db]);

  return (
    <OfflineDataContext.Provider
      value={{
        db,
        userId,
        isOfflineMode: true,
        routines,
        items,
        activeRoutine,
        setActiveRoutine,
        refresh: reloadData,
      }}
    >
      {children}
    </OfflineDataContext.Provider>
  );
}

export function ConvexClientProvider({ children }: { children: ReactNode }) {
  const convexClient = useMemo(() => {
    if (isOnlineBackendConfigured) {
      return new ConvexReactClient(convexUrl);
    }
    return null;
  }, []);

  if (isOnlineBackendConfigured && convexClient) {
    return (
      <ClerkProvider
        publishableKey={clerkPublishableKey}
        appearance={{
          baseTheme: dark,
          variables: {
            colorBackground: "#14141b",
            colorText: "#e8e8e2",
            colorPrimary: "#93add4",
            colorInputBackground: "#101016",
          },
        }}
      >
        <ConvexProviderWithClerk client={convexClient} useAuth={useAuth}>
          <OfflineDataProvider>{children}</OfflineDataProvider>
        </ConvexProviderWithClerk>
      </ClerkProvider>
    );
  }

  return <OfflineDataProvider>{children}</OfflineDataProvider>;
}
