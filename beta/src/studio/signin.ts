export function readConfirmation(input: string, origin: string) {
  const value = input.trim();
  if (/^\d{6,10}$/.test(value)) return { token: value };
  const invalid = 'Paste the address after opening the email button, or enter the numeric code if your email includes one.';
  let callback: URL;
  try { callback = new URL(value); }
  catch { throw new Error(invalid); }
  if (callback.origin !== origin && callback.origin !== 'http://localhost:3000') throw new Error(invalid);
  const params = callback.searchParams;
  const hash = new URLSearchParams(callback.hash.slice(1));
  if (params.has('error') || hash.has('error') || params.has('error_code') || hash.has('error_code')) {
    throw new Error('This link is invalid or expired. Request a fresh email and open only the newest button once.');
  }
  const code = params.get('code');
  if (!code) throw new Error(invalid);
  return { code };
}
