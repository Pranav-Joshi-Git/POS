import { TestBed } from '@angular/core/testing';
import { ADMIN_GUIDE, COUNTER_GUIDE } from '../../data/help-content';
import { AuthService } from '../../services/auth.service';
import { HelpPage } from './help-page';

// Creates the Help page for a person who is (or is not) an Admin.
function createPage(isAdmin: boolean): { element: HTMLElement; click: (text: string) => void } {
  TestBed.resetTestingModule();
  TestBed.configureTestingModule({
    providers: [{ provide: AuthService, useValue: { isAdmin: () => isAdmin } }],
  });
  const fixture = TestBed.createComponent(HelpPage);
  fixture.detectChanges();
  const element = fixture.nativeElement as HTMLElement;

  const click = (text: string): void => {
    const button = [...element.querySelectorAll('button')].find((b) =>
      b.textContent?.includes(text),
    );
    button!.click();
    fixture.detectChanges();
  };
  return { element, click };
}

describe('HelpPage', () => {
  it('shows only the counter guide to a Counter login', () => {
    const { element } = createPage(false);
    expect(element.querySelectorAll('[role=tab]')).toHaveLength(0);
    expect(element.textContent).toContain(COUNTER_GUIDE[0].title);
    expect(element.textContent).not.toContain(ADMIN_GUIDE[0].title);
  });

  it('shows the owner guide and the counter guide to an Admin', () => {
    const { element, click } = createPage(true);
    expect(element.querySelectorAll('[role=tab]')).toHaveLength(2);
    expect(element.textContent).toContain(ADMIN_GUIDE[0].title);

    click('Counter guide');
    expect(element.textContent).toContain(COUNTER_GUIDE[0].title);
    expect(element.textContent).not.toContain(ADMIN_GUIDE[0].title);
  });

  it('opens a topic when tapped and closes it when tapped again', () => {
    const { element, click } = createPage(false);
    const firstStep = COUNTER_GUIDE[0].steps![0];
    expect(element.textContent).not.toContain(firstStep);

    click(COUNTER_GUIDE[0].title);
    expect(element.textContent).toContain(firstStep);

    click(COUNTER_GUIDE[0].title);
    expect(element.textContent).not.toContain(firstStep);
  });
});

describe('help content', () => {
  it('gives every topic a unique id and something to read', () => {
    const topics = [...ADMIN_GUIDE, ...COUNTER_GUIDE];
    expect(new Set(topics.map((topic) => topic.id)).size).toBe(topics.length);
    for (const topic of topics) {
      expect(topic.intro || topic.steps || topic.notes || topic.table).toBeTruthy();
    }
  });
});
