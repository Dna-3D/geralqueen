let loader

export function loadFlutterwaveCheckout() {
  if (typeof window.FlutterwaveCheckout === 'function') {
    return Promise.resolve(window.FlutterwaveCheckout)
  }
  if (!loader) {
    loader = new Promise((resolve, reject) => {
      const script = document.createElement('script')
      script.src = 'https://checkout.flutterwave.com/v3.js'
      script.async = true
      script.onload = () => {
        if (typeof window.FlutterwaveCheckout === 'function') resolve(window.FlutterwaveCheckout)
        else reject(new Error('Flutterwave checkout did not initialize.'))
      }
      script.onerror = () => reject(new Error('Could not load Flutterwave checkout. Check your connection and try again.'))
      document.head.appendChild(script)
    }).catch((error) => {
      loader = null
      throw error
    })
  }
  return loader
}
