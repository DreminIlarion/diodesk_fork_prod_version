from uuid import uuid4

import pytest

from src.projects.domain.entities import Project, ProjectStage
from src.projects.domain.vo import ProjectKey, ProjectStageStatus as Status, ProjectStatus


@pytest.mark.parametrize("before", list(Status))
@pytest.mark.parametrize("after", list(Status))
def test_stage_can_be_reopened(before, after):
    project = Project.create("Delivery", ProjectKey("SHIP"), uuid4())
    stage = ProjectStage(project_id=project.id, name="Pilot", execution_order=1, status=Status.PLANNED)
    project.stages.append(stage)
    project.set_stage_status(stage.id, before)
    project.set_stage_status(stage.id, after)
    assert stage.status == after
    assert bool(stage.completed_at) == (after == Status.COMPLETED)
    if after == Status.PLANNED:
        assert stage.started_at is None
    elif after != Status.SKIPPED:
        assert stage.started_at is not None
    finished = after in {Status.COMPLETED, Status.SKIPPED}
    assert project.status == (ProjectStatus.COMPLETED if finished else ProjectStatus.ACTIVE)
