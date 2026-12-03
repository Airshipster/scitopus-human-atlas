import type { Part, SceneState, SystemId } from './anatomy';
export function hideSelectedParts(state: SceneState): SceneState {
    return { ...state, hiddenParts: [...new Set([...state.hiddenParts, ...state.selected])], selected: [], isolate: false };
}
export function showAllSystems(state: SceneState, systems: readonly SystemId[]): SceneState {
    return { ...state, visible: [...systems], hiddenParts: [], selected: [], isolate: false };
}
export function partVisibility(state: SceneState): (part: Part) => boolean {
    const hidden = new Set(state.hiddenParts), visible = new Set(state.visible), selected = new Set(state.selected);
    return part => !hidden.has(part.id) && (state.isolate ? selected.has(part.id) : visible.has(part.system) || selected.has(part.id));
}
