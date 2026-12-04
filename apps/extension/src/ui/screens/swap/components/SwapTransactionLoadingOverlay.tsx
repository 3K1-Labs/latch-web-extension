import { LoadingScreen } from '../../../components/LoadingScreen'

export function SwapTransactionLoadingOverlay() {
  return (
    <LoadingScreen
      placement="contained"
      label="Swapping..."
      description="Please wait while your transaction is confirmed on the Stellar network."
    />
  )
}
