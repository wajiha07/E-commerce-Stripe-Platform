import { BadRequestException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { UsersService } from './users.service';

describe('UsersService.updateProfile', () => {
  const baseUser = { id: 'u1', email: 'a@b.co', firstName: 'A', lastName: 'B', phone: null, role: 'CUSTOMER' };

  it('rejects a password change without the correct current password', async () => {
    const passwordHash = await bcrypt.hash('correct-horse', 4);
    const prisma: any = {
      user: { findUnique: jest.fn().mockResolvedValue({ passwordHash }), update: jest.fn() },
    };
    const svc = new UsersService(prisma);

    await expect(svc.updateProfile('u1', { password: 'NewPassword1!' })).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      svc.updateProfile('u1', { password: 'NewPassword1!', currentPassword: 'wrong' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.user.update).not.toHaveBeenCalled();
  });

  it('allows a password change with the correct current password', async () => {
    const passwordHash = await bcrypt.hash('correct-horse', 4);
    const prisma: any = {
      user: {
        findUnique: jest.fn().mockResolvedValue({ passwordHash }),
        update: jest.fn().mockResolvedValue(baseUser),
      },
    };
    await new UsersService(prisma).updateProfile('u1', {
      password: 'NewPassword1!',
      currentPassword: 'correct-horse',
    });
    const data = prisma.user.update.mock.calls[0][0].data;
    expect(await bcrypt.compare('NewPassword1!', data.passwordHash)).toBe(true);
  });

  it('updates names without requiring a password', async () => {
    const prisma: any = { user: { findUnique: jest.fn(), update: jest.fn().mockResolvedValue(baseUser) } };
    await new UsersService(prisma).updateProfile('u1', { firstName: 'New' });
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
    expect(prisma.user.update.mock.calls[0][0].data.passwordHash).toBeUndefined();
  });
});
