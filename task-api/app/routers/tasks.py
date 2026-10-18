from fastapi import APIRouter, HTTPException, status

from app.auth import CurrentUserDep, DbDep
from app.models import Task
from app.schemas import TaskCreate, TaskPublic, TaskUpdate

router = APIRouter(prefix="/tasks", tags=["tasks"])


@router.get("", response_model=list[TaskPublic])
def list_tasks(db: DbDep, user: CurrentUserDep) -> list[Task]:
    return db.query(Task).filter(Task.owner_id == user.id).order_by(Task.created_at.desc()).all()


@router.post("", response_model=TaskPublic, status_code=status.HTTP_201_CREATED)
def create_task(body: TaskCreate, db: DbDep, user: CurrentUserDep) -> Task:
    task = Task(title=body.title, description=body.description, owner_id=user.id)
    db.add(task)
    db.commit()
    db.refresh(task)
    return task


def _get_owned_task(db: DbDep, user: CurrentUserDep, task_id: int) -> Task:
    task = db.query(Task).filter(Task.id == task_id, Task.owner_id == user.id).first()
    if not task:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
    return task


@router.get("/{task_id}", response_model=TaskPublic)
def get_task(task_id: int, db: DbDep, user: CurrentUserDep) -> Task:
    return _get_owned_task(db, user, task_id)


@router.patch("/{task_id}", response_model=TaskPublic)
def update_task(task_id: int, body: TaskUpdate, db: DbDep, user: CurrentUserDep) -> Task:
    task = _get_owned_task(db, user, task_id)
    data = body.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(task, key, value)
    db.commit()
    db.refresh(task)
    return task


@router.delete("/{task_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_task(task_id: int, db: DbDep, user: CurrentUserDep) -> None:
    task = _get_owned_task(db, user, task_id)
    db.delete(task)
    db.commit()
