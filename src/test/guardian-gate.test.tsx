import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from "@tanstack/react-router";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { GuardianGate } from "@/components/mindbridge/guardian-gate";
import { MindBridgeProvider, useMindBridge } from "@/components/mindbridge/mindbridge-provider";
import { GUEST_CONSENT_KEY, GUEST_DATA_KEY } from "@/lib/guest-data";

function GateHarness() {
  const { isReady, consentSatisfied } = useMindBridge();
  if (!isReady) return <div>loading</div>;
  if (!consentSatisfied) return <GuardianGate featureName="saving check-ins" />;
  return <div>unlocked-workspace</div>;
}

function renderWithRouter() {
  const queryClient = new QueryClient();
  const rootRoute = createRootRoute();
  const indexRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/",
    component: () => (
      <MindBridgeProvider>
        <GateHarness />
      </MindBridgeProvider>
    ),
  });
  const supportRoute = createRoute({
    getParentRoute: () => rootRoute,
    path: "/support",
    component: () => <div>support-page</div>,
  });
  const router = createRouter({
    routeTree: rootRoute.addChildren([indexRoute, supportRoute]),
    history: createMemoryHistory({ initialEntries: ["/"] }),
    context: { queryClient },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
    </QueryClientProvider>,
  );
}

describe("Guardian consent gate behavior", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("requires guardian method verification for ages 13-17 and stores consent separately from check-ins", async () => {
    renderWithRouter();

    const teenBtn = await screen.findByRole("button", { name: /Ages 13–17/i });
    fireEvent.click(teenBtn);

    const coPresentBtn = await screen.findByRole("button", {
      name: /Parent or guardian is right here/i,
    });
    fireEvent.click(coPresentBtn);

    const checkbox = await screen.findByRole("checkbox");
    fireEvent.click(checkbox);

    const confirmBtn = screen.getByRole("button", { name: /Confirm guardian permission/i });
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(screen.getByText("unlocked-workspace")).toBeInTheDocument();
    });

    expect(window.localStorage.getItem(GUEST_CONSENT_KEY)).toContain("co-present");
    expect(window.localStorage.getItem(GUEST_DATA_KEY)).toBeNull();
  });
});
