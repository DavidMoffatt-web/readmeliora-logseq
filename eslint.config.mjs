import js from '@eslint/js';
import regexp from 'eslint-plugin-regexp';
import tseslint from 'typescript-eslint';
import { rules } from './test/lint/rules.mjs';

export default tseslint.config({
	files: ['core/**/*.ts', 'src/**/*.ts'],
	extends: [js.configs.recommended, tseslint.configs.recommended],
	plugins: { regexp, readmeliora: { rules } },
	languageOptions: { parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname } },
	rules: {
		// The type check knows the names.
		'no-undef': 'off',
		'readmeliora/no-silent-catch': 'error',
		'readmeliora/own-key-lookup': 'error',
		'@typescript-eslint/no-floating-promises': 'error',
		'@typescript-eslint/no-misused-promises': ['error', { checksVoidReturn: false }],
		// Text from an article that makes one of these slow stops the whole app.
		'regexp/no-super-linear-backtracking': ['error', { report: 'potential' }],
		'regexp/no-super-linear-move': ['error', { report: 'potential' }]
	}
});
