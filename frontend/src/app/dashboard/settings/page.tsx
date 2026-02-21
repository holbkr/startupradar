"use client";

import { useState, useEffect } from "react";
import api from "@/lib/api";
import { useAuth } from "@/stores/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";

export default function SettingsPage() {
  const { user, updateProfile, refreshUser } = useAuth();
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileForm, setProfileForm] = useState({
    first_name: user?.first_name ?? "",
    last_name: user?.last_name ?? "",
    phone: user?.phone ?? "",
  });

  useEffect(() => {
    if (user) {
      setProfileForm({ first_name: user.first_name, last_name: user.last_name, phone: user.phone });
    }
  }, [user?.id]);

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [passwordSaving, setPasswordSaving] = useState(false);
  const [passwordError, setPasswordError] = useState("");

  const [mfaSetupData, setMfaSetupData] = useState<{ qr_code: string; secret: string } | null>(null);
  const [mfaVerifyCode, setMfaVerifyCode] = useState("");
  const [mfaVerifying, setMfaVerifying] = useState(false);
  const [mfaDisabling, setMfaDisabling] = useState(false);

  const handleSaveProfile = async () => {
    setProfileSaving(true);
    try {
      await updateProfile(profileForm);
    } finally {
      setProfileSaving(false);
    }
  };

  const handleChangePassword = async () => {
    setPasswordError("");
    if (newPassword !== confirmPassword) {
      setPasswordError("New password and confirmation do not match.");
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError("New password must be at least 8 characters.");
      return;
    }
    setPasswordSaving(true);
    try {
      await api.post("/auth/change-password/", {
        old_password: oldPassword,
        new_password: newPassword,
      });
      setOldPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (err: unknown) {
      setPasswordError(
        (err as { response?: { data?: { detail?: string } } })?.response?.data?.detail ?? "Failed to change password."
      );
    } finally {
      setPasswordSaving(false);
    }
  };

  const handleMfaSetup = async () => {
    try {
      const { data } = await api.post<{ qr_code: string; secret: string }>("/auth/mfa/setup/");
      setMfaSetupData(data);
    } catch {
      // ignore
    }
  };

  const handleMfaVerify = async () => {
    if (!mfaVerifyCode || mfaVerifyCode.length !== 6) return;
    setMfaVerifying(true);
    try {
      await api.post("/auth/mfa/verify/", { otp_code: mfaVerifyCode });
      setMfaSetupData(null);
      setMfaVerifyCode("");
      await refreshUser();
    } finally {
      setMfaVerifying(false);
    }
  };

  const handleMfaDisable = async () => {
    setMfaDisabling(true);
    try {
      await api.post("/auth/mfa/disable/");
      await refreshUser();
    } finally {
      setMfaDisabling(false);
    }
  };

  if (!user) return null;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold">Settings</h1>
        <p className="text-muted-foreground">Manage your account and security</p>
      </div>

      <Tabs defaultValue="profile">
        <TabsList>
          <TabsTrigger value="profile">Profile</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
        </TabsList>

        <TabsContent value="profile">
          <Card>
            <CardHeader>
              <CardTitle>Profile</CardTitle>
              <CardDescription>Update your personal information</CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <label className="text-sm font-medium">First name</label>
                <Input
                  value={profileForm.first_name}
                  onChange={(e) => setProfileForm((p) => ({ ...p, first_name: e.target.value }))}
                  placeholder="First name"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Last name</label>
                <Input
                  value={profileForm.last_name}
                  onChange={(e) => setProfileForm((p) => ({ ...p, last_name: e.target.value }))}
                  placeholder="Last name"
                />
              </div>
              <div>
                <label className="text-sm font-medium">Email</label>
                <Input value={user.email} readOnly disabled className="bg-muted" />
              </div>
              <div>
                <label className="text-sm font-medium">Phone</label>
                <Input
                  value={profileForm.phone}
                  onChange={(e) => setProfileForm((p) => ({ ...p, phone: e.target.value }))}
                  placeholder="Phone number"
                />
              </div>
              <Button onClick={handleSaveProfile} disabled={profileSaving}>
                {profileSaving ? "Saving..." : "Save"}
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security">
          <div className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle>Change password</CardTitle>
                <CardDescription>Update your password to keep your account secure</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium">Current password</label>
                  <Input
                    type="password"
                    value={oldPassword}
                    onChange={(e) => setOldPassword(e.target.value)}
                    placeholder="Enter current password"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">New password</label>
                  <Input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Enter new password"
                  />
                </div>
                <div>
                  <label className="text-sm font-medium">Confirm new password</label>
                  <Input
                    type="password"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    placeholder="Confirm new password"
                  />
                </div>
                {passwordError && <p className="text-sm text-destructive">{passwordError}</p>}
                <Button onClick={handleChangePassword} disabled={passwordSaving}>
                  {passwordSaving ? "Changing..." : "Change password"}
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Multi-factor authentication</CardTitle>
                <CardDescription>Add an extra layer of security to your account</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {user.is_mfa_enabled ? (
                  <div className="flex items-center gap-2">
                    <Badge variant="success">MFA is enabled</Badge>
                    <Button variant="destructive" size="sm" onClick={handleMfaDisable} disabled={mfaDisabling}>
                      {mfaDisabling ? "Disabling..." : "Disable MFA"}
                    </Button>
                  </div>
                ) : mfaSetupData ? (
                  <div className="space-y-4">
                    <div>
                      <p className="text-sm font-medium mb-2">Scan with your authenticator app</p>
                      <img
                        src={mfaSetupData.qr_code}
                        alt="QR code for MFA setup"
                        className="h-40 w-40 border rounded"
                      />
                      <p className="text-sm text-muted-foreground mt-2">Or enter this secret manually: {mfaSetupData.secret}</p>
                    </div>
                    <div className="flex gap-2">
                      <Input
                        placeholder="Enter 6-digit code"
                        value={mfaVerifyCode}
                        onChange={(e) => setMfaVerifyCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                        maxLength={6}
                      />
                      <Button onClick={handleMfaVerify} disabled={mfaVerifying || mfaVerifyCode.length !== 6}>
                        {mfaVerifying ? "Verifying..." : "Verify"}
                      </Button>
                    </div>
                    <Button variant="outline" size="sm" onClick={() => { setMfaSetupData(null); setMfaVerifyCode(""); }}>
                      Cancel
                    </Button>
                  </div>
                ) : (
                  <Button onClick={handleMfaSetup}>Enable MFA</Button>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
