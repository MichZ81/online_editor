import type { TAccountEditForm } from '../hooks/useAccountEdit';

const AVATAR_COLORS = [
    ['#245953', '#7ec8a5'],
    ['#3a4f7a', '#c2d9ff'],
    ['#6c3428', '#f7c8a1'],
    ['#444b6e', '#f8d082'],
    ['#24527a', '#a7d7c5'],
    ['#5f264a', '#ffb4b4']
] as const;

const getHash = (value: string) => {
    return Array.from(value).reduce((result, character) => {
        return result + character.charCodeAt(0);
    }, 0);
};

const encodeSvg = (svg: string) => {
    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
};

export const getAccountInitials = (account: Partial<TAccountEditForm>) => {
    const parts = [account.name, account.surname]
        .map((part) => part?.trim())
        .filter((part): part is string => Boolean(part));

    if (parts.length) {
        return parts
            .slice(0, 2)
            .map((part) => part[0])
            .join('')
            .toUpperCase();
    }

    const fallback = account.login || account.email || 'User';
    return fallback.trim().slice(0, 2).toUpperCase();
};

export const createInitialsAvatar = (account: Partial<TAccountEditForm>) => {
    const initials = getAccountInitials(account);
    const colorIndex = getHash(`${account.email ?? ''}${account.name ?? ''}`) % AVATAR_COLORS.length;
    const [background, foreground] = AVATAR_COLORS[colorIndex];
    const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
            <rect width="256" height="256" rx="48" fill="${background}"/>
            <circle cx="196" cy="52" r="42" fill="${foreground}" opacity="0.42"/>
            <circle cx="48" cy="210" r="66" fill="${foreground}" opacity="0.28"/>
            <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle"
                font-family="Arial, sans-serif" font-size="84" font-weight="700" fill="#ffffff">
                ${initials}
            </text>
        </svg>
    `;

    return encodeSvg(svg);
};

export const createRandomAvatar = (account: Partial<TAccountEditForm>) => {
    const initials = getAccountInitials(account);
    const colorIndex = Math.floor(Math.random() * AVATAR_COLORS.length);
    const [background, foreground] = AVATAR_COLORS[colorIndex];
    const accent = AVATAR_COLORS[(colorIndex + 2) % AVATAR_COLORS.length][1];
    const firstCircle = {
        cx: 48 + Math.floor(Math.random() * 160),
        cy: 36 + Math.floor(Math.random() * 96),
        r: 28 + Math.floor(Math.random() * 36)
    };
    const secondCircle = {
        cx: 28 + Math.floor(Math.random() * 164),
        cy: 136 + Math.floor(Math.random() * 72),
        r: 42 + Math.floor(Math.random() * 44)
    };
    const rotation = Math.floor(Math.random() * 36) - 18;
    const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="256" height="256" viewBox="0 0 256 256">
            <rect width="256" height="256" rx="48" fill="${background}"/>
            <circle cx="${firstCircle.cx}" cy="${firstCircle.cy}" r="${firstCircle.r}" fill="${foreground}" opacity="0.48"/>
            <circle cx="${secondCircle.cx}" cy="${secondCircle.cy}" r="${secondCircle.r}" fill="${accent}" opacity="0.32"/>
            <path d="M-18 196 C48 132, 96 252, 168 184 C204 150, 238 168, 274 126 L274 274 L-18 274 Z"
                fill="${foreground}" opacity="0.24" transform="rotate(${rotation} 128 128)"/>
            <text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle"
                font-family="Arial, sans-serif" font-size="84" font-weight="700" fill="#ffffff">
                ${initials}
            </text>
        </svg>
    `;

    return encodeSvg(svg);
};

export const fileToDataUrl = (file: File) => {
    return new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result ?? ''));
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
    });
};
