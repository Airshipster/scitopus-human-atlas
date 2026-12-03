export interface ScreenRect {
    left: number;
    right: number;
    top: number;
    bottom: number;
    width: number;
    height: number;
}
export interface SceneOverlays {
    header?: ScreenRect | null;
    identity?: ScreenRect | null;
    dock?: ScreenRect | null;
    systems?: ScreenRect | null;
    details?: ScreenRect | null;
    search?: ScreenRect | null;
    nav?: ScreenRect | null;
    actions?: ScreenRect | null;
}
export function sceneViewport(w: number, h: number, overlay: SceneOverlays): ScreenRect {
    const mobile = w < 768;
    let left = 16, right = w - 16, top = 64, bottom = h - 16;
    const { header, identity, dock, systems, details, search, nav, actions } = overlay;
    if (header)
        top = Math.max(top, header.bottom + 10);
    if (identity)
        top = Math.max(top, identity.bottom + 12);
    if (actions)
        top = Math.max(top, actions.bottom + 12);
    if (dock)
        bottom = Math.min(bottom, dock.top - 12);
    if (systems) {
        if (!mobile && systems.width < w * .55)
            left = Math.max(left, systems.right + 14);
        else if (systems.width > w * .55)
            bottom = Math.min(bottom, systems.top - 12);
    }
    if (details) {
        if (!mobile && details.width < w * .6)
            right = Math.min(right, details.left - 14);
        else if (details.width > w * .55)
            bottom = Math.min(bottom, details.top - 12);
        else
            right = Math.min(right, details.left - 14);
    }
    if (search) {
        if (!mobile && search.width < w * .6)
            right = Math.min(right, search.left - 14);
        else if (search.width > w * .55)
            bottom = Math.min(bottom, search.top - 12);
    }
    if (nav) {
        if (nav.height > nav.width * 1.5 && nav.left > w * .5)
            right = Math.min(right, nav.left - 10);
        else if (nav.width > w * .4 && nav.top < h * .5)
            top = Math.max(top, nav.bottom + 8);
    }
    if (right - left < 40) {
        left = 16;
        right = w - 16;
    }
    if (bottom - top < 40) {
        top = header ? header.bottom + 8 : 64;
        bottom = Math.max(top + 40, h - 120);
    }
    return { left, right, top, bottom, width: right - left, height: bottom - top };
}
export function viewOffset(w: number, h: number, space: ScreenRect) {
    return { x: w / 2 - (space.left + space.right) / 2, y: h / 2 - (space.top + space.bottom) / 2 };
}
export function fittedDistance(w: number, h: number, space: ScreenRect, aspect: number, fov: number, width: number, height: number, depth: number, margin = 1.16) {
    const tan = Math.tan(fov * Math.PI / 360);
    return Math.max(height * h / space.height, width * w / (space.width * aspect)) / (2 * tan) * margin + depth;
}
