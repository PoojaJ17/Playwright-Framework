/**
 * config/environment.js
 * Centralized environment & URL configuration
 * Supports: dev, staging, prod, local
 * 
 * Usage:
 *   import { getBaseURL, getTimeout } from '../config/environment';
 *   const baseURL = getBaseURL(); // https://www.saucedemo.com/ (or env override)
 */

const ENV = process.env.ENV || 'prod';

const ENVIRONMENTS = {
  local: {
    baseURL: 'http://localhost:3000',
    timeout: 5000,
  },
  dev: {
    baseURL: 'https://dev-saucedemo.example.com',
    timeout: 10000,
  },
  staging: {
    baseURL: 'https://staging-saucedemo.example.com',
    timeout: 10000,
  },
  prod: {
    baseURL: process.env.BASE_URL || 'https://www.saucedemo.com',
    timeout: 15000,
  },
};

export const config = {
  env: ENV,
  ...ENVIRONMENTS[ENV],
  
  // Retry & resilience
  retries: {
    elementWait: 3,      // Retry finding element 3 times
    actionRetry: 2,      // Retry clicks/fills 2 times
  },

  // Timeouts
  timeouts: {
    element: getTimeout('element'),    // 5s default
    navigation: getTimeout('navigation'), // 10s default
    api: getTimeout('api'),            // 20s default
  },

  // Logging
  debug: process.env.DEBUG === 'true',
};

export function getBaseURL() {
  return config.baseURL;
}

export function getTimeout(type = 'element') {
  const timeoutMap = {
    element: 5000,
    navigation: 10000,
    api: 20000,
  };
  return timeoutMap[type] || timeoutMap.element;
}

export function getEnv() {
  return config.env;
}

/**
 * Base URL for Restful-Booker API tests
 */
export const apiBaseURL = 'https://restful-booker.herokuapp.com';
