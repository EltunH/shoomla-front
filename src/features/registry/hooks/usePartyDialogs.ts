import { useReducer } from 'react';
import type { Party } from '../types';

// Which registry dialog is open. Local state: only this screen needs it.
type DialogState =
  | { kind: 'closed' }
  | { kind: 'create' }
  | { kind: 'edit'; party: Party }
  | { kind: 'detail'; party: Party }
  | { kind: 'delete'; party: Party };

type Action = DialogState;

const reducer = (_state: DialogState, action: Action): DialogState => action;

export function usePartyDialogs() {
  const [state, dispatch] = useReducer(reducer, { kind: 'closed' });
  return {
    state,
    close: () => dispatch({ kind: 'closed' }),
    openCreate: () => dispatch({ kind: 'create' }),
    openEdit: (party: Party) => dispatch({ kind: 'edit', party }),
    openDetail: (party: Party) => dispatch({ kind: 'detail', party }),
    openDelete: (party: Party) => dispatch({ kind: 'delete', party }),
  };
}
