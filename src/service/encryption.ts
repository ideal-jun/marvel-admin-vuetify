export const clientId = import.meta.env.VITE_MARVEL_CLIENT_ID;

export async function encodePayload(payload: object) {
  if (import.meta.env.VITE_MARVEL_ENCRYPT === 'N') return { data: payload };

  const [{ default: CryptoJS }, { default: JSEncrypt }] = await Promise.all([import('crypto-js'), import('jsencrypt')]);
  const key = CryptoJS.lib.WordArray.random(16).toString();
  const rsa = new JSEncrypt();
  rsa.setPublicKey(import.meta.env.VITE_MARVEL_PUBLIC_KEY);
  const encryptedKey = rsa.encrypt(btoa(key));
  if (!encryptedKey) throw new Error('请求加密公钥无效');

  const data = CryptoJS.AES.encrypt(JSON.stringify(payload), CryptoJS.enc.Utf8.parse(key), {
    mode: CryptoJS.mode.ECB,
    padding: CryptoJS.pad.Pkcs7
  }).toString();

  // Axios would JSON-quote the raw ciphertext.
  return {
    data,
    headers: { 'encrypt-key': encryptedKey, 'Content-Type': 'application/json' },
    transformRequest: () => data
  };
}
