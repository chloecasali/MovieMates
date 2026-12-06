import { useNetworkState } from "expo-network";

// en ligne tant que le réseau n'est pas signalé coupé : au premier rendu
// l'état est encore inconnu, et le bandeau ne doit pas clignoter
export function useOnline(): boolean {
  const { isConnected, isInternetReachable } = useNetworkState();
  return isConnected !== false && isInternetReachable !== false;
}
