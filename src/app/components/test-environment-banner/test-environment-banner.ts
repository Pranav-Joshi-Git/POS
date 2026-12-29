import { Component } from '@angular/core';
import { FIREBASE_CONFIG } from '../../data/firebase-config';
import { isTestProject } from '../../utils/test-project';

// An amber strip shown only when the app is connected to the test (dev) Firebase project,
// so nobody mistakes test data for the live outlet. The live build never shows it.
@Component({
  selector: 'app-test-environment-banner',
  templateUrl: './test-environment-banner.html',
})
export class TestEnvironmentBanner {
  protected readonly isTest = isTestProject(FIREBASE_CONFIG.projectId);
}
