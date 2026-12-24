import { useTaskBoardState } from './useTaskBoardState';
import { useBoardScroll } from './useBoardScroll';
import { useTaskQueries } from './useTaskQueries';
import { useTaskTransitions } from './useTaskTransitions';
import { useTaskDrag } from './useTaskDrag';
import { useBoardNavigation } from './useBoardNavigation';
import { useBoardView } from './useBoardView';

export function useTasksModel() {
  const taskBoardState = useTaskBoardState();
  const board = { ...taskBoardState, ...useTaskQueries(taskBoardState) };
  const boardScroll = useBoardScroll(board);
  const taskTransitions = useTaskTransitions(board);
  const taskDrag = useTaskDrag({ ...board, ...taskTransitions });
  const boardView = useBoardView(board);
  const navigation = useBoardNavigation(board);

  return { ...navigation, ...board, ...boardScroll, ...taskTransitions, ...taskDrag, ...boardView };
}
