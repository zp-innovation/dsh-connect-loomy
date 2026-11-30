declare const __DSH_LOOMY_VERSION__: string
export const LOOMY_CONNECT_VERSION: string = typeof __DSH_LOOMY_VERSION__ === 'string' && __DSH_LOOMY_VERSION__ !== '' ? __DSH_LOOMY_VERSION__ : '0.0.0-dev'
