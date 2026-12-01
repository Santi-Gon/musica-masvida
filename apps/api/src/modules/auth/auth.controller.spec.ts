import { NotFoundException } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';

describe('AuthController test-only user setup', () => {
  const authService = {
    setupInitialUser: jest.fn(),
  };
  const controller = new AuthController(authService as unknown as AuthService);
  const originalNodeEnv = process.env.NODE_ENV;

  afterEach(() => {
    process.env.NODE_ENV = originalNodeEnv;
    jest.clearAllMocks();
  });

  it('does not expose demo user setup in production', async () => {
    process.env.NODE_ENV = 'production';

    await expect(controller.setupUser()).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(authService.setupInitialUser).not.toHaveBeenCalled();
  });
});
