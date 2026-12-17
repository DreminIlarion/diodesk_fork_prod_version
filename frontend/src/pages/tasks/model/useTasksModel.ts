import { useTaskBoardState } from './useTaskBoardState';
import { useBoardScroll } from './useBoardScroll';
import { useTaskQueries } from './useTaskQueries';
import { useTaskTransitions } from './useTaskTransitions';
import { useTaskDrag } from './useTaskDrag';
import { useBoardNavigation } from './useBoardNavigation';
import { useBoardView } from './useBoardView';

export function useTasksModel() {
  const taskBoardState = useTaskBoardState();
  const boardScroll = useBoardScroll(taskBoardState);
  const taskQueries = useTaskQueries(taskBoardState);
  const taskTransitions = useTaskTransitions({ ...taskBoardState, ...taskQueries });
  const taskDrag = useTaskDrag({ ...taskBoardState, ...taskTransitions, ...taskQueries });
  const boardView = useBoardView(taskBoardState);

  const navigation = useBoardNavigation({ ...taskBoardState, ...taskQueries });

  return { ...navigation, ...taskBoardState, ...boardScroll, ...taskQueries, ...taskTransitions, ...taskDrag, ...boardView };
}
