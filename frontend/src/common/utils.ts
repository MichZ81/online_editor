export const getServerBaseUlr = () =>
    import.meta.env.VITE_SERVER_BASE_URL ?? 'https://certezik-neuro-student.amvera.io';

export const apiKey = import.meta.env.VITE_GOOGLE_API_KEY ?? 'AIzaSyBtKjF0QD0zMe04ZVAqJCYT2402xfJgl0Y';
export const apiUrl =
    import.meta.env.VITE_GOOGLE_API_URL ?? 'https://www.googleapis.com/webfonts/v1/webfonts';
